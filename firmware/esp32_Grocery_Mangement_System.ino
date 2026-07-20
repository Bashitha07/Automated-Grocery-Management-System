/*
 * Pantry Plus - ESP32 Firmware
 * Reads 3 load cells via HX711 amplifiers, sends weight to Firebase over WiFi.
 * Group 15 - IE1004 Computational Thinking Project
 * Need to set up the WiFi Configurations
 */

#include <WiFi.h>
#include <FirebaseESP32.h>
#include "HX711.h"

// ---------- WiFi Config ----------
#define WIFI_SSID "WIFI_SSID"  // Add WiFi details
#define WIFI_PASSWORD "WIFI_PASSWORD"

// ---------- Firebase Config ----------
#define FIREBASE_HOST "FIREBASE_URL"
#define FIREBASE_AUTH "FIREBASE_SECRET"

// ---------- Hardware Pins ----------
const int NUM_SCALES = 3;
const int LOADCELL_DOUT_PIN[NUM_SCALES] = {2, 4, 5};
const int LOADCELL_SCK_PIN = 18;

// Calibration factors, tune per load cell
float calibrationFactor[NUM_SCALES] = {2280.0, 2280.0, 2280.0};

HX711 scales[NUM_SCALES];
FirebaseData firebaseData;
FirebaseConfig firebaseConfig;
FirebaseAuth firebaseAuth;

// Local buffer used when WiFi drops, holds last known weights
float lastWeight[NUM_SCALES] = {0, 0, 0};
bool pendingUpdate[NUM_SCALES] = {false, false, false};

void connectWiFi() {
  Serial.print("Connecting to WiFi");
  WiFi.begin(WIFI_SSID, WIFI_PASSWORD);
  while (WiFi.status() != WL_CONNECTED) {
    delay(300);
    Serial.print(".");
  }
  Serial.println();
  Serial.print("Connected, IP: ");
  Serial.println(WiFi.localIP());
}

void setup() {
  Serial.begin(115200);

  connectWiFi();

  firebaseConfig.host = FIREBASE_HOST;
  firebaseConfig.signer.tokens.legacy_token = FIREBASE_AUTH;
  Firebase.begin(&firebaseConfig, &firebaseAuth);
  Firebase.reconnectWiFi(true);

  for (int i = 0; i < NUM_SCALES; i++) {
    scales[i].begin(LOADCELL_DOUT_PIN[i], LOADCELL_SCK_PIN);
    scales[i].set_scale(calibrationFactor[i]);
    scales[i].tare(); // zero at startup, assumes empty container
    Serial.print("Scale ");
    Serial.print(i + 1);
    Serial.println(" ready.");
  }
}

void loop() {
  if (WiFi.status() != WL_CONNECTED) {
    Serial.println("WiFi lost, reconnecting...");
    connectWiFi();
  }

  for (int i = 0; i < NUM_SCALES; i++) {
    float weight = scales[i].get_units(5); // average of 5 readings
    if (weight < 0) weight = 0;

    // only push if changed meaningfully, saves bandwidth
    if (abs(weight - lastWeight[i]) > 1.0) {
      lastWeight[i] = weight;
      pendingUpdate[i] = true;
    }

    if (pendingUpdate[i]) {
      String path = "/Scales/Scale" + String(i + 1);
      if (Firebase.setFloat(firebaseData, path, weight)) {
        pendingUpdate[i] = false; // sent, clear buffer flag
      } else {
        Serial.print("Firebase write failed for ");
        Serial.println(path);
        Serial.println(firebaseData.errorReason());
        // pendingUpdate stays true, retried next loop
      }
    }
  }

  delay(500); // ~500ms latency target
}
