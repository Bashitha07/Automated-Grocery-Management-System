"""
Pantry Plus - Backend API
Manages grocery metadata (name, expiry, id). Weight comes from Firebase on the
frontend side; this backend just tracks item records, per the report's design
(Firebase = weight only, Python env = everything else).
"""

from flask import Flask, request, jsonify
from flask_cors import CORS
import json
import os
from datetime import datetime

app = Flask(__name__)
CORS(app)  # allow requests from the web app

DB_FILE = "grocery_db.json"


def load_db():
    if not os.path.exists(DB_FILE):
        return []
    with open(DB_FILE, "r") as f:
        return json.load(f)


def save_db(data):
    with open(DB_FILE, "w") as f:
        json.dump(data, f, indent=2)


def next_id(db):
    return max([item["id"] for item in db], default=0) + 1


@app.route("/groceries", methods=["GET"])
def get_groceries():
    return jsonify(load_db())


@app.route("/add_grocery", methods=["POST"])
def add_grocery():
    data = request.json
    if not data or "name" not in data or "expiry" not in data:
        return jsonify({"status": "error", "message": "name and expiry required"}), 400

    db = load_db()
    item = {
        "id": next_id(db),
        "name": data["name"],
        "expiry": data["expiry"],
        "weight": float(data.get("weight", 0)),
        "scale": data.get("scale"),  # e.g. "Scale1", or null for manual entry
        "created_at": datetime.utcnow().isoformat()
    }
    db.append(item)
    save_db(db)
    return jsonify({"status": "success", "item": item})


@app.route("/update_grocery/<int:item_id>", methods=["PUT"])
def update_grocery(item_id):
    data = request.json
    db = load_db()
    for item in db:
        if item["id"] == item_id:
            if "weight" in data:
                item["weight"] = float(data["weight"])
            if "expiry" in data:
                item["expiry"] = data["expiry"]
            save_db(db)
            return jsonify({"status": "success", "item": item})
    return jsonify({"status": "error", "message": "item not found"}), 404


@app.route("/delete_grocery/<int:item_id>", methods=["DELETE"])
def delete_grocery(item_id):
    db = load_db()
    new_db = [item for item in db if item["id"] != item_id]
    if len(new_db) == len(db):
        return jsonify({"status": "error", "message": "item not found"}), 404
    save_db(new_db)
    return jsonify({"status": "success"})


if __name__ == "__main__":
    app.run(debug=True, port=5000)
