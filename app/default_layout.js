// Generated from web/default_layout.json by tools/embed_web.py. Do not edit.
window.DEFAULT_LAYOUT = {
  "format": "obd-layout",
  "version": 1,
  "name": "Implicit",
  "screen": {
    "w": 480,
    "h": 320
  },
  "theme": {
    "bg": "#000000",
    "text": "#FFFFFF",
    "accent": "#FFAA00",
    "dim": "#8C8C8C",
    "border": "#2A2A2C",
    "warn": "#FFD000",
    "crit": "#FF3B30"
  },
  "pages": [
    {
      "name": "Principal",
      "widgets": [
        { "type": "value", "x": 8, "y": 6, "w": 150, "h": 34, "param": "battery", "style": "inline", "icon": "car_battery", "font": 24, "dec": 1, "color": "text", "low": 11.8 },
        { "type": "status", "x": 170, "y": 10, "w": 150, "h": 24 },
        { "type": "value", "x": 322, "y": 6, "w": 150, "h": 34, "param": "load", "style": "inline", "icon": "gauge", "font": 24, "color": "text" },
        { "type": "segbar", "x": 8, "y": 50, "w": 464, "h": 158, "param": "torque_nm", "min": 0, "max": 400, "segments": 28, "ticks": true, "color": "accent", "value": true, "font": 48 },
        { "type": "box", "x": 0, "y": 214, "w": 480, "h": 1 },
        { "type": "box", "x": 240, "y": 215, "w": 1, "h": 105 },
        { "type": "value", "x": 10, "y": 222, "w": 222, "h": 92, "param": "coolant", "label": "Apă", "icon": "coolant_temperature", "font": 40, "color": "text", "warn": 105, "crit": 115 },
        { "type": "value", "x": 250, "y": 222, "w": 222, "h": 92, "param": "oil_est", "label": "Ulei", "icon": "oil_temperature", "font": 40, "color": "text", "warn": 120, "crit": 135 }
      ]
    },
    {
      "name": "Compact",
      "widgets": [
        { "type": "value", "x": 16, "y": 14, "w": 214, "h": 78, "param": "coolant", "style": "inline", "icon": "coolant_temperature", "iconColor": "dim", "font": 48, "dec": 0, "color": "text", "warn": 105, "crit": 115 },
        { "type": "value", "x": 256, "y": 14, "w": 214, "h": 78, "param": "oil_est", "style": "inline", "icon": "oil_temperature", "iconColor": "dim", "font": 48, "dec": 0, "color": "text", "warn": 120, "crit": 135 },
        { "type": "value", "x": 16, "y": 121, "w": 214, "h": 78, "param": "battery", "style": "inline", "icon": "car_battery", "iconColor": "dim", "font": 48, "dec": 1, "color": "text", "low": 11.8 },
        { "type": "value", "x": 256, "y": 121, "w": 214, "h": 78, "param": "intake_temp", "style": "inline", "icon": "thermometer", "iconColor": "dim", "font": 48, "dec": 0, "color": "text" },
        { "type": "value", "x": 16, "y": 228, "w": 214, "h": 78, "param": "torque_nm", "style": "inline", "icon": "engine", "iconColor": "dim", "font": 48, "dec": 0, "color": "text" },
        { "type": "value", "x": 256, "y": 228, "w": 214, "h": 78, "param": "boost", "style": "inline", "icon": "car_turbocharger", "iconColor": "dim", "font": 48, "dec": 2, "color": "text" },
        { "type": "box", "x": 12, "y": 106, "w": 456, "h": 2 },
        { "type": "box", "x": 12, "y": 213, "w": 456, "h": 2 },
        { "type": "box", "x": 239, "y": 14, "w": 2, "h": 292 }
      ]
    },
    {
      "name": "Motor",
      "widgets": [
        { "type": "arc", "x": 6, "y": 6, "w": 152, "h": 152, "param": "rpm", "min": 0, "max": 7000, "label": "rpm", "font": 32, "color": "accent", "warn": 5500, "crit": 6500 },
        { "type": "arc", "x": 164, "y": 6, "w": 152, "h": 152, "param": "speed", "min": 0, "max": 240, "label": "km/h", "font": 32, "color": "text" },
        { "type": "arc", "x": 322, "y": 6, "w": 152, "h": 152, "param": "boost", "min": -1, "max": 2, "dec": 2, "label": "Turbo bar", "font": 24, "color": "text", "warn": 1.6, "crit": 1.9 },
        { "type": "bar", "x": 10, "y": 172, "w": 460, "h": 40, "param": "throttle", "min": 0, "max": 100, "label": "Clapetă", "color": "text" },
        { "type": "value", "x": 10, "y": 226, "w": 148, "h": 86, "param": "intake_temp", "label": "Aer admisie", "icon": "thermometer", "font": 32, "color": "text" },
        { "type": "value", "x": 166, "y": 226, "w": 148, "h": 86, "param": "timing", "label": "Avans", "icon": "sine_wave", "font": 32, "color": "text" },
        { "type": "value", "x": 322, "y": 226, "w": 148, "h": 86, "param": "maf", "label": "Debit aer g/s", "icon": "air_filter", "font": 32, "color": "text" }
      ]
    },
    {
      "name": "Harta",
      "widgets": [
        { "type": "enginemap", "x": 6, "y": 4, "w": 468, "h": 312, "view": "grid" }
      ]
    },
    {
      "name": "Grafice", "hidden": true,
      "widgets": [
        { "type": "chart", "x": 6, "y": 6, "w": 468, "h": 150, "param": "rpm", "min": 0, "max": 7000, "seconds": 60, "label": "Turație", "color": "accent" },
        { "type": "chart", "x": 6, "y": 164, "w": 468, "h": 150, "param": "coolant", "min": 40, "max": 120, "seconds": 300, "label": "Apă", "color": "text" }
      ]
    },
    {
      "name": "Consum",
      "widgets": [
        { "type": "value", "x": 10, "y": 8, "w": 225, "h": 92, "param": "consumption", "label": "Consum L/100 km", "icon": "fuel", "font": 40, "color": "accent" },
        { "type": "value", "x": 245, "y": 8, "w": 225, "h": 92, "param": "fuel_rate", "label": "Consum L/h", "icon": "fuel", "font": 40, "color": "text" },
        { "type": "bar", "x": 10, "y": 112, "w": 460, "h": 44, "param": "fuel_level", "min": 0, "max": 100, "label": "Rezervor", "color": "text", "low": 12 },
        { "type": "value", "x": 10, "y": 170, "w": 148, "h": 70, "param": "ambient", "label": "Exterior", "icon": "weather_windy", "font": 24, "color": "text" },
        { "type": "value", "x": 166, "y": 170, "w": 148, "h": 70, "param": "runtime", "label": "Timp motor", "icon": "timer_outline", "font": 24, "color": "text" },
        { "type": "value", "x": 322, "y": 170, "w": 148, "h": 70, "param": "ecu_volt", "label": "Tensiune", "icon": "flash", "font": 24, "dec": 1, "color": "text" },
        { "type": "label", "x": 10, "y": 270, "w": 460, "h": 30, "text": "Ține apăsat pe ecran pentru meniu", "font": 14, "color": "dim", "align": "center" }
      ]
    },
    {
      "name": "Filtru particule",
      "widgets": [
        { "type": "label", "x": 12, "y": 8, "w": 300, "h": 26, "text": "Funingine în filtru", "font": 20, "color": "dim" },
        { "type": "value", "x": 12, "y": 48, "w": 300, "h": 100, "param": "dpf_soot", "style": "inline", "font": 48, "color": "accent", "warn": 70, "crit": 90 },
        { "type": "bar", "x": 12, "y": 160, "w": 456, "h": 24, "param": "dpf_soot", "label": "", "min": 0, "max": 100, "color": "accent", "warn": 70, "crit": 90 },
        { "type": "box", "x": 0, "y": 214, "w": 480, "h": 1 },
        { "type": "box", "x": 160, "y": 215, "w": 1, "h": 105 },
        { "type": "box", "x": 320, "y": 215, "w": 1, "h": 105 },
        { "type": "value", "x": 10, "y": 224, "w": 144, "h": 88, "param": "dpf_temp", "label": "Temp. filtru", "font": 32, "color": "text", "warn": 650 },
        { "type": "value", "x": 170, "y": 224, "w": 144, "h": 88, "param": "dpf_dp", "label": "Presiune filtru", "font": 32, "color": "text" },
        { "type": "value", "x": 330, "y": 224, "w": 144, "h": 88, "param": "boost", "label": "Turbo", "font": 32, "dec": 2, "color": "text" }
      ]
    }
  ]
};
