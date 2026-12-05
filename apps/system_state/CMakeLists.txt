# System State standalone application.
# Ported from CCIMXDesktop's SystemState. The UI is rebuilt with QuarkWidgets
# MD3 widgets + plain Qt labels (no QtCharts dependency, no .ui files).
# CFDesktop launches this binary via AppLaunchService (QProcess), so it runs
# in its own process (isolated from the desktop shell).
#
# CPU/memory probes come straight from the root cfbase target (the same
# library the desktop and test/system build against). The former CFDeskit
# carried a static copy under vendored-cfbase/; that copy is gone, and
# apps/CMakeLists.txt deploys libcfbase.so next to the app so it still runs
# without the desktop's bin/ on the loader path.

# Standalone System State executable (consumed by CFDesktop via QProcess).
qt_add_executable(system_state
    main.cpp
    system_state_panel.cpp
)

target_link_libraries(system_state PRIVATE
    cfbase
    QuarkWidgets::quarkwidgets
    Qt6::Widgets
)

# App package is self-contained: executable + manifest land together in
# <build>/apps/system_state/ and, once installed, <prefix>/apps/system_state/. At runtime
# AppDiscoverer scans <active_root>/apps/<id>/app.json (Linux default
# ~/desktop), resolves exec to the co-located absolute path, and
# AppLaunchService launches it directly — no working-directory dependency,
# no PATH search needed.
set(SYSTEM_STATE_APP_DIR "${CMAKE_BINARY_DIR}/apps/system_state")
set_target_properties(system_state PROPERTIES
    RUNTIME_OUTPUT_DIRECTORY "${SYSTEM_STATE_APP_DIR}"
)

# Deploy the manifest next to the executable (at configure time).
configure_file("${CMAKE_CURRENT_SOURCE_DIR}/app.json" "${SYSTEM_STATE_APP_DIR}/app.json" COPYONLY)
