#!/bin/sh
set -eu
# All launch and test paths should target the same installed iPhone.
xcrun simctl list devices available -j | python3 -c '
import json, re, sys

phones = []
for runtime, devices in json.load(sys.stdin)["devices"].items():
    version = re.search(r"\.iOS-(\d+)", runtime)
    if version and int(version[1]) >= 17:
        for device in devices:
            model = device.get("deviceTypeIdentifier", device["name"]).split(".")[-1]
            if model.startswith("iPhone"):
                phones.append(device)
if not phones:
    sys.exit("No iPhone Simulator on iOS 17 or newer. See SETUP.md for installation steps.")

def priority(phone):
    name = phone["name"]
    return ("Pro Max" in name, phone["state"] == "Booted", name == "iPhone 17 Pro Max", name)

print(max(phones, key=priority)["udid"])'
