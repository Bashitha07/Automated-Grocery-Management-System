# Pantry Plus: Smart Grocery Management System

**IE1004 – Computational Thinking Project | Group 15**
**October 2024**

## 📝 Abstract

The Pantry Plus project is an IoT-based solution designed to minimize household food waste and improve grocery management efficiency. By integrating high-precision hardware with a real-time web application, the system tracks remaining quantities and expiry dates, allowing users to make informed decisions about their inventory.

## 🚀 Key Features

- **Real-Time Weight Tracking:** Monitoring of three separate grocery items using 5kg load cells with a margin of error of less than 1%.
- **Color-Coded Status Alerts:** Visual cues in the web interface to prompt immediate action:
  - 🟢 Green: Normal stock levels.
  - 🟡 Yellow: Low stock levels (about to run out).
  - 🔴 Red: Items nearing their expiry date.
  - 🟠 Orange: Items that are both low in stock and nearing expiry.
- **Dynamic Dashboard:** A responsive interface for adding, updating, viewing, and deleting grocery items.
- **Waste Reduction:** Quantitative testing showed the system can reduce household grocery waste by approximately 20%.

## 🏗️ System Architecture

The project employs a modular three-tier architecture:

**Hardware Tier:**
- 3x Load Cells: Measure the physical weight of items.
- 3x HX711 Amplifiers: Convert analog pressure signals into digital data.
- ESP32 Microcontroller: Serves as the central hub for data processing and Wi-Fi communication.

**Communication Tier:**
- Wi-Fi & Firebase: The ESP32 transmits real-time weight updates to a Firebase Realtime Database.
- Local Buffering: The firmware includes a mechanism to queue data during network interruptions to ensure reliability.

**Software Tier:**
- Web Application: Built with HTML, CSS, and JavaScript for the front end.
- Backend: A Python virtual environment manages grocery metadata (names, IDs, and expiry dates).

## 🛠️ Installation & Setup

### 1. Hardware Assembly
- Connect three load cells to three HX711 amplifiers.
- Wire the amplifiers to the ESP32 microcontroller following the system circuit diagram.
- Calibrate the scales iteratively to ensure precise readings despite environmental factors.

### 2. Firmware Configuration
- Use the Arduino IDE to flash the ESP32.
- Install required libraries: `HX711` and `FirebaseESP32`.
- Update the source code with your local Wi-Fi SSID, password, and Firebase API credentials.

### 3. Web App Deployment
- Configure the `firebase-config.js` file with your project details.
- Deploy the application using `app.py` or host the `index.html` file within the Python virtual environment.

## 📊 System Performance

- **Latency:** Data synchronization between the hardware and the web interface occurs in less than 500 milliseconds.
- **Reliability:** The system remains stable through Wi-Fi interruptions via ESP32 local queuing.
- **Accessibility:** The responsive design ensures functionality across desktops, tablets, and smartphones.

## 🔮 Future Enhancements

- **Automated Entry:** Implementing QR or barcode scanners to eliminate manual data entry for item names and expiry dates.
- **Firebase Listeners:** Enabling dynamic, real-time UI updates without requiring manual refreshes.
- **Multi-User Support:** Adding authentication and data segmentation for shared households.
- **Advanced Analytics:** Using machine learning to predict consumption patterns and suggest shopping lists.
- **Security:** Moving API keys to a secure server environment to prevent exposure in the web frontend.

## 👥 Contributors

- B.A. Sellapperuma (IT24103485)
- W.A.N.M. Jayarathna (IT24103464)
- S.M.T. Samarakoon (IT24103462)
- A. Piranavan (IT24101506)

---

## 📄 License

This project is licensed under the **MIT License**.

You may use, copy, modify, merge, publish, distribute, sublicense, and sell copies of this software. You must include the copyright notice and this permission notice in all copies or substantial portions of the software. The software is provided **"as is"**, without warranty of any kind, express or implied.

**Copyright (c) 2026 Bashitha Sellapperuma** — [it24103485@my.sliit.lk](mailto:it24103485@my.sliit.lk)

See the [LICENSE](LICENSE) file for the full text of the license.
