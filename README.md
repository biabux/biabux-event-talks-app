# BigQuery Release Notes Hub 🚀

A premium, modern web dashboard built with **Python Flask** and **Vanilla HTML, CSS, and JavaScript**. 

This application fetches the official Google Cloud BigQuery Release Notes XML feed, parses the daily entries into distinct categorized updates (Features, Issues, Changes, and Deprecations), and provides an interactive UI to browse, filter, search, and tweet about specific updates.

---

## ✨ Features

- **Real-Time Atom Feed Parsing**: Automatically fetches the official GCP RSS feed, parses custom namespaces, and structures feed content dynamically.
- **Granular Category Splitting**: Daily logs are separated into clean cards based on update type (e.g. `Feature`, `Issue`, `Changed`, `Deprecated`).
- **Premium Dark-Theme Design**: Highly polished responsive glassmorphism UI utilizing deep indigo colors, modern typography (Outfit & Inter), and micro-animations.
- **Instant Search & Filtering**: Client-side query matching across update contents and quick-filter category pills.
- **X (Twitter) Composer Modal**: 
  - Dynamic template formatting for target posts.
  - Smart text truncation to enforce the 280-character limit while preserving resource links and hashtags.
  - Interactive SVG progress ring indicating remaining character limits.
  - Quick text copying and integration with X Web Intent.

---

## 📁 Project Structure

```
├── app.py                  # Flask application server (XML parser & API routes)
├── requirements.txt        # Python library dependencies
├── .gitignore              # Git ignore rules for virtual environments, OS & IDE files
├── README.md               # Project documentation
├── templates/
│   └── index.html          # Web application structure & modal template
└── static/
    ├── style.css           # Custom glassmorphic styling guide
    └── app.js              # Client state, rendering, filters & Tweet modal controller
```

---

## 🛠️ Getting Started & Installation

Follow these steps to run the application locally on your machine:

### Prerequisites
Make sure you have Python 3 installed. You can check your version by running:
```bash
python3 --version
```

### 1. Clone & Navigate
Navigate to the project root directory:
```bash
cd /Users/biancazuniga/agy2-projects/bigquery-release-notes
```

### 2. Configure Virtual Environment & Install Dependencies
Create a virtual environment to manage dependencies locally:
```bash
# Create a venv named 'venv'
python3 -m venv venv

# Activate the virtual environment
source venv/bin/activate

# Install Flask and parser dependencies
pip install -r requirements.txt
```

### 3. Launch the Server
Start the Flask application server:
```bash
python app.py
```
By default, the server will start in debug mode on port **5001**:
👉 **[http://localhost:5001](http://localhost:5001)**

---

## 🔄 API Endpoint

The server exposes a clean REST API:
- **`GET /api/releases`**: Returns a JSON representation of parsed release notes.
  - **Structure**:
    ```json
    {
      "updated_at": "2026-06-15T00:00:00-07:00",
      "entries": [
        {
          "date": "June 15, 2026",
          "id": "tag:google.com,2016:bigquery-release-notes#June_15_2026",
          "iso_date": "2026-06-15T00:00:00-07:00",
          "link": "https://docs.cloud.google.com/bigquery/docs/release-notes#June_15_2026",
          "updates": [
            {
              "id": "tag:google.com,2016:bigquery-release-notes#June_15_2026-0",
              "type": "Feature",
              "html": "<p>...</p>",
              "text": "Plain text content with resolved hyperlinks..."
            }
          ]
        }
      ]
    }
    ```

---

## 📡 Deployment & Repository

This project is set up to track a remote repository on GitHub:
- **GitHub Origin**: `https://github.com/biabux/biabux-event-talks-app.git`

To push updates:
```bash
git add .
git commit -m "Your commit message"
git push
```

---

## 📜 Attribution & License
- Release notes data is fetched in real-time from the [Official Google Cloud Platform RSS feed](https://docs.cloud.google.com/feeds/bigquery-release-notes.xml).
- Developed using Python, Flask, and Vanilla CSS/JS.
