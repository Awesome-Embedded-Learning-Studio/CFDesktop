# Bundled desktop apps, imported from the CFDeskit repository (git subtree,
# 2026-12-05). Each entry is an independent executable that CFDesktop (or any
# launcher) starts via QProcess — they are not linked into any desktop shell, so
# a crash or hang cannot take down the shell. Provenance is tracked in
# document/todo/desktop/aels_cross_repo_deps.md.
#
# QuarkWidgets, aex and cfbase come from the root build (the submodule and the
# targets under third_party/ and base/), so every app is built against exactly
# the revision the desktop itself uses.

# Shared app headers (e.g. abi_check.hpp) — visible to every app subdirectory.
include_directories(${CMAKE_CURRENT_SOURCE_DIR})

add_subdirectory(calculator)
add_subdirectory(noter)
add_subdirectory(alarm_clock)
add_subdirectory(calendar)
add_subdirectory(system_state)

# ============================================================
# Runtime layout (deployment isolation, kept from CFDeskit)
# ============================================================
# Build tree: each executable lands in <build>/apps/<id>/ next to its
# app.json; CMake's default build rpath points it at libquarkwidgets.so and
# libcfbase.so where those targets are produced (<build>/bin/).
#
# Install tree: <prefix>/apps/<id>/{exe, app.json} plus one copy each of
# libquarkwidgets.so and libcfbase.so under <prefix>/apps/. Apps carry
# INSTALL_RPATH=$ORIGIN/.. so they always load those copies, independent of
# any desktop bin/ layout — abi_check.hpp verifies at startup that the
# QuarkWidgets copy matches the compile-time ABI.
foreach(app calculator noter alarm_clock calendar system_state)
    set_target_properties(${app} PROPERTIES
        INSTALL_RPATH "$ORIGIN/..")
    install(TARGETS ${app} RUNTIME DESTINATION apps/${app})
    install(FILES "${CMAKE_CURRENT_SOURCE_DIR}/${app}/app.json" DESTINATION apps/${app})
endforeach()
install(FILES "$<TARGET_FILE:quarkwidgets>" "$<TARGET_FILE:cfbase>" DESTINATION apps)

# Unit tests live under test/apps/ (repo convention) and are wired from the
# root test/CMakeLists.txt, which ctest --test-dir <build>/test picks up.
