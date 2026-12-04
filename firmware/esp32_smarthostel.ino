/*
 * SmartHostel — FUTURE PHASE ESP32 / Wokwi IoT Starter Firmware
 * Note: NOT required for the software MVP demo (FastAPI runs a built-in simulator).
 *
 * In Wokwi (https://wokwi.com), use two potentiometers on GPIO 34 (electricity)
 * and GPIO 35 (water flow) + an LED/Relay on GPIO 26.
 */

#include <WiFi.h>
#include <HTTPClient.h>

// Wi-Fi credentials ("Wokwi-GUEST" with empty password works inside Wokwi simulator)
const char* ssid = "Wokwi-GUEST";
const char* password = "";

// Replace with your local machine LAN IP or deployed FastAPI URL
const char* serverUrl = "http://YOUR_PC_IP:8000/api/v1/iot/readings";
const char* deviceToken = "esp32_demo_room_101";

const int ELEC_PIN = 34;   // Potentiometer / SCT-013 / PZEM proxy
const int WATER_PIN = 35;  // Potentiometer / YF-S201 proxy
const int RELAY_PIN = 26;  // Relay / Status LED

void setup() {
  Serial.begin(115200);
  pinMode(RELAY_PIN, OUTPUT);
  digitalWrite(RELAY_PIN, HIGH);

  WiFi.begin(ssid, password);
  Serial.print("Connecting to WiFi");
  while (WiFi.status() != WL_CONNECTED) {
    delay(500);
    Serial.print(".");
  }
  Serial.println("\nConnected! IP: " + WiFi.localIP().toString());
}

void loop() {
  if (WiFi.status() == WL_CONNECTED) {
    int rawElec = analogRead(ELEC_PIN);
    int rawWater = analogRead(WATER_PIN);

    // Scale 0-4095 ADC into realistic hourly kWh (0.05..5.5) and Liters (1..160)
    float electricityKwh = (rawElec / 4095.0) * 5.5;
    float waterLiters = (rawWater / 4095.0) * 160.0;

    HTTPClient http;
    http.begin(serverUrl);
    http.addHeader("Content-Type", "application/json");

    String payload = String("{\"device_token\":\"") + deviceToken +
                     "\",\"electricity_kwh\":" + String(electricityKwh, 3) +
                     ",\"water_liters\":" + String(waterLiters, 1) + "}";

    int httpCode = http.POST(payload);
    if (httpCode > 0) {
      String response = http.getString();
      Serial.println("HTTP " + String(httpCode) + " -> " + response);

      // Simple relay state check from JSON response
      if (response.indexOf("\"relay_state\":false") >= 0) {
        digitalWrite(RELAY_PIN, LOW);
      } else {
        digitalWrite(RELAY_PIN, HIGH);
      }
    } else {
      Serial.println("POST failed: " + http.errorToString(httpCode));
    }
    http.end();
  }
  delay(10000); // Send telemetry every 10 seconds
}
