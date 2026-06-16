import re
import urllib.parse
import xml.etree.ElementTree as ET
from bs4 import BeautifulSoup
from flask import Flask, jsonify, render_template, request
import requests

app = Flask(__name__)

FEED_URL = "https://docs.cloud.google.com/feeds/bigquery-release-notes.xml"


def clean_text(html_content):
    """Extracts clean text from HTML content for tweeting."""
    soup = BeautifulSoup(html_content, "html.parser")
    # Replace links with their text and URL in parentheses
    for a in soup.find_all("a"):
        href = a.get("href", "")
        # Resolve relative URLs just in case
        if href.startswith("/"):
            href = "https://cloud.google.com" + href
        a.replace_with(f"{a.text} ({href})")

    text = soup.get_text(separator=" ").strip()
    # Collapse multiple spaces
    text = re.sub(r"\s+", " ", text)
    return text


def parse_feed():
    """Fetches the XML feed and parses it into structured release notes."""
    try:
        response = requests.get(FEED_URL, timeout=10)
        response.raise_for_status()
    except Exception as e:
        return {"error": f"Failed to fetch feed: {str(e)}"}, 500

    try:
        # Register namespaces to parse correctly
        # The feed has xmlns="http://www.w3.org/2005/Atom"
        root = ET.fromstring(response.content)
        namespace = {"atom": "http://www.w3.org/2005/Atom"}

        feed_updated = root.find("atom:updated", namespace)
        feed_updated_str = feed_updated.text if feed_updated is not None else ""

        entries = []
        entry_nodes = root.findall("atom:entry", namespace)

        for entry_idx, entry in enumerate(entry_nodes):
            title_node = entry.find("atom:title", namespace)
            id_node = entry.find("atom:id", namespace)
            updated_node = entry.find("atom:updated", namespace)

            # Find alternate link
            link_node = None
            for l in entry.findall("atom:link", namespace):
                if l.get("rel") == "alternate" or not l.get("rel"):
                    link_node = l
                    break

            date_str = title_node.text if title_node is not None else "Unknown Date"
            entry_id = id_node.text if id_node is not None else f"entry-{entry_idx}"
            iso_date = updated_node.text if updated_node is not None else ""
            alternate_link = (
                link_node.get("href")
                if link_node is not None
                else "https://cloud.google.com/bigquery/docs/release-notes"
            )

            # Parse content
            content_node = entry.find("atom:content", namespace)
            content_html = (
                content_node.text if content_node is not None else ""
            )

            # Parse individual updates inside the content
            updates = []
            if content_html:
                soup = BeautifulSoup(content_html, "html.parser")
                headers = soup.find_all("h3")

                if not headers:
                    # If there are no h3 tags, treat the whole content as one update
                    text = clean_text(content_html)
                    updates.append(
                        {
                            "id": f"{entry_id}-0",
                            "type": "Update",
                            "html": content_html,
                            "text": text,
                        }
                    )
                else:
                    for h_idx, header in enumerate(headers):
                        note_type = header.text.strip()
                        # Accumulate siblings until the next h3
                        note_html_parts = []
                        sibling = header.next_sibling
                        while sibling and sibling.name != "h3":
                            note_html_parts.append(str(sibling))
                            sibling = sibling.next_sibling

                        html_content = "".join(note_html_parts).strip()
                        text_content = clean_text(html_content)

                        updates.append(
                            {
                                "id": f"{entry_id}-{h_idx}",
                                "type": note_type,
                                "html": html_content,
                                "text": text_content,
                            }
                        )

            entries.append(
                {
                    "date": date_str,
                    "iso_date": iso_date,
                    "id": entry_id,
                    "link": alternate_link,
                    "updates": updates,
                }
            )

        return {
            "updated_at": feed_updated_str,
            "entries": entries,
        }, 200

    except Exception as e:
        return {"error": f"Failed to parse XML: {str(e)}"}, 500


@app.route("/")
def index():
    return render_template("index.html")


@app.route("/api/releases")
def get_releases():
    data, status_code = parse_feed()
    return jsonify(data), status_code


if __name__ == "__main__":
    app.run(host="0.0.0.0", port=5001, debug=True)
