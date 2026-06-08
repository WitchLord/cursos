#include <Adafruit_NeoPixel.h>
#include "USB.h"
#include "USBHIDKeyboard.h"

#define BUTTON_PIN 4
#define LED_PIN    18
#define NUM_LEDS   30

Adafruit_NeoPixel strip(NUM_LEDS, LED_PIN, NEO_GRB + NEO_KHZ800);
USBHIDKeyboard Keyboard;

bool lastReading = HIGH;
bool stableState = HIGH;
unsigned long lastChange = 0;
const unsigned long debounceMs = 30;

unsigned long ultimaAnim = 0;
unsigned long impactoAte = 0;
int passo = 0;

void setup() {
  pinMode(BUTTON_PIN, INPUT_PULLUP);
  Serial.begin(115200);
  strip.begin();
  strip.setBrightness(120);
  Keyboard.begin();
  USB.begin();
  Serial.println("Pronto. Apertou = ESPACO no PC.");
}

void loop() {
  // Botão
  bool reading = digitalRead(BUTTON_PIN);
  if (reading != lastReading) { lastChange = millis(); lastReading = reading; }
  if (millis() - lastChange > debounceMs && reading != stableState) {
    stableState = reading;
    if (stableState == LOW) onPress();
  }

  // Animação
  if (millis() < impactoAte) {
    desenharImpacto();
  } else if (millis() - ultimaAnim > 30) {
    ultimaAnim = millis();
    desenharIdle();
  }
}

void onPress() {
  Keyboard.write(' ');     // tecla pro PC
  impactoAte = millis() + 100;   // dispara flash visual
  Serial.println("APERTADO!");
}

void desenharImpacto() {
  for (int i = 0; i < NUM_LEDS; i++) {
    strip.setPixelColor(i, strip.Color(255, 120, 0));
  }
  strip.show();
}

void desenharIdle() {
  float onda = (sin(passo * 0.05) + 1.0) / 2.0;
  int brilho = onda * 60;
  for (int i = 0; i < NUM_LEDS; i++) {
    strip.setPixelColor(i, strip.Color(brilho, brilho / 4, 0));
  }
  strip.show();
  passo++;
}