# PlatformIO notes

## Layout
```
platformio.ini   # boards, platform, framework, libs
src/             # main.cpp and logic
include/         # headers
lib/             # private libraries / drivers
test/            # unit tests
hardware/        # pinout, wiring notes (not used by the build)
```

## Commands (run from the project folder)
- `pio run` : build
- `pio run -t upload` : flash (confirm with me first)
- `pio run -t clean` : clean build
- `pio check` : static analysis
- `pio test -e native` : run logic tests on the PC (needs a native env and a C/C++ compiler)
- `pio device list` : find the serial port
- `pio project init --board <id>` : set up an existing folder
- `pio pkg install -l "<library>"` : add a library (then pin its version in platformio.ini)

## Windows setup
- The VS Code PlatformIO extension installs the CLI at `%USERPROFILE%\.platformio\penv\Scripts\pio.exe`.
  If `pio --version` is not recognised in a terminal, add that folder to PATH or use the full path.
- Upload fails with "could not open port": close any open serial monitor, check the cable (data cable, not charge-only), and re-run `pio device list`.
- ESP32 may need you to hold BOOT while uploading starts.

## Gitignore
Never commit `.pio/` (build output). The project template already ignores it.
