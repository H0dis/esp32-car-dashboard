<p align="center">
  <img src="docs/social-preview.png" alt="Digital Car Dashboard" width="100%">
</p>

<p align="center">
  <img alt="C++" src="https://img.shields.io/badge/C%2B%2B-Arduino-00599c?logo=cplusplus&logoColor=white">
  <img alt="PlatformIO" src="https://img.shields.io/badge/PlatformIO-build-f5822a?logo=platformio&logoColor=white">
  <img alt="LVGL" src="https://img.shields.io/badge/LVGL-9.2-3b6df0">
  <img alt="ESP32" src="https://img.shields.io/badge/ESP32-2432S022C-e7352c">
</p>

# Digital Car Dashboard

Computer de bord digital care are un layout basic cu 3 valori: presiune ulei, temperatura apa si temperatura ulei.

Ruleaza pe modulul ESP32-2432S022C (ecran 240x320, ST7789), cu interfata realizata in LVGL.

## Pornire

Proiectul se construieste cu [PlatformIO](https://platformio.org/):

```bash
pio run -t upload
```

Pinii display-ului si ai touch-ului sunt definiti in `platformio.ini`, iar configurarea LVGL in `include/lv_conf.h`.
