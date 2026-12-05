cmake_minimum_required(VERSION 3.16)
# Include build log helper
message("Including Requested CMake Dependencies...")
include(cmake/build_log_helper.cmake)
message("Logger OK")
message("Including Requested CMake Dependencies OK")

# Toolchain configuration (must be before project() call)
# Supports both:
#   cmake -DCMAKE_TOOLCHAIN_FILE=/path/to/toolchain.cmake -S . -B out/build
#   cmake -DUSE_TOOLCHAIN=windows/llvm -S . -B out/build
include(cmake/check_toolchain.cmake)

project(CFDesktop
    VERSION 1.0.1
    DESCRIPTION "CFDesktop: Given Your Device Portable Desktop Anywhere"
    HOMEPAGE_URL "https://github.com/Awesome-Embedded-Learning-Studio/CFDesktop"
    LANGUAGES CXX C
)

# ============================================================
# Pre-configure Checks and Setup
# ============================================================
include(cmake/check_pre_configure.cmake)

# Configure git hooks (core.hooksPath) so pre-commit/pre-push work after configure
include(cmake/install_hooks.cmake)

# ============================================================
# Generate Meta Information Headers
# ============================================================
include(cmake/generate_meta_info.cmake)


# Generate meta info headers after Qt6 is found
cf_generate_meta_info()

# Generate desktop_settings.h
include(cmake/generate_desktop_settings.cmake)
cf_generate_desktop_settings()

# Apply desktop root overlay (needs CFDESKTOP_DEFAULT_ROOT from above)
cf_apply_desktop_root_overlay()

# ============================================================
# Third-party: aex (foundation utils, header-only). MUST precede base —
# the slimmed cfbase links aex::aex for expected/scope_guard/macro.
#
# aex is vendored as plain sources (no submodule, no download step).
# third_party/aex is a byte-identical snapshot of upstream commit
# 11ea60a26c1aef3d1173f4b7f609746aa8b13042 (v0.1.0 plus its CI commit),
# taken on 2026-12-05. Upstream main has since removed every header this
# project uses, so the pointer can no longer follow upstream.
#
# The tree hash must stay equal to
#   9747e61f1f471492653558a480a727a770fb0b31
# check with: git rev-parse HEAD:third_party/aex
# Do not edit the vendored tree in place. Provenance and the update
# policy live in document/todo/desktop/aels_cross_repo_deps.md.
# ============================================================
add_subdirectory(third_party/aex)

# Log base module start
log_module_start("base")
add_subdirectory(base)
# Log base module end
log_module_end("base")

# NOTE: ui/ was extracted to the QuarkWidgets submodule (Phase 2). It is consumed
# below via setup_third_party() before desktop, which links QuarkWidgets::quarkwidgets.
# GIT_TAG is the submodule pin (third_party/QuarkWidgets) rather than a release
# tag: the fallback only runs when the submodule is not checked out, and it must
# build the same revision as the submodule or APIs such as
# Application::setAnimationFrameRate (used by ui/CFDesktopEntity.cpp) go missing.
include(cmake/third_party_helper.cmake)
setup_third_party(
    NAME           QuarkWidgets
    GIT_REPOSITORY https://github.com/Awesome-Embedded-Learning-Studio/QuarkWidgets.git
    GIT_TAG        cc59c4d5cc372e00fb7b4e7c61bc44bd7ef326fa)

# Bundled desktop apps live under apps/ (imported from the former CFDeskit
# repository). They are independent executables started via QProcess, installed
# into <prefix>/apps/<id>/ where AppDiscoverer scans them at runtime; the
# desktop shell never links them. See apps/README.md for the deployment contract.
# The option is declared here (before test/) so test/ can gate test/apps/ on it.
option(CFDESKTOP_BUILD_APPS "Build the bundled desktop apps under apps/" ON)

# ============================================================
# UI layer (Material Design 3 components, platform backends; was desktop/ui/)
# ============================================================
log_module_start("ui")
add_subdirectory(ui)
log_module_end("ui")

# ============================================================
# Main layer (init chain + entry; was desktop/main/)
# ============================================================
log_module_start("main")
add_subdirectory(main)
log_module_end("main")

# ============================================================
# Unified CFDesktop Shared Library — assembles static libs from base/ui/main.
# Moved here from the deleted desktop/CMakeLists.txt.
# ============================================================
log_info("Desktop" "Creating unified CFDesktop shared library")

add_library(CFDesktop_shared SHARED)

if(WIN32)
    target_compile_definitions(CFDesktop_shared PRIVATE CFDESKTOP_EXPORTS)
endif()
if(UNIX AND NOT APPLE)
    target_compile_options(CFDesktop_shared PRIVATE -fvisibility=hidden)
endif()

target_include_directories(CFDesktop_shared PUBLIC
    $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}>
    $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/base>
    $<BUILD_INTERFACE:${CMAKE_CURRENT_SOURCE_DIR}/main>
)

# Static libs folded into the .so via --whole-archive.
set(CFDESKTOP_STATIC_LIBS
    cffilesystem
    cfconfig
    cfasciiart
    CFDesktopMain
    CFDesktopUi
    cf_desktop_render
    cfipc
    cfcrash
)

# Sources compiled directly into the DLL (with CFDESKTOP_EXPORTS defined).
target_sources(CFDesktop_shared PRIVATE
    ${CMAKE_CURRENT_SOURCE_DIR}/main/desktop_run_session.cpp
)

if(MSVC)
    target_link_libraries(CFDesktop_shared PRIVATE ${CFDESKTOP_STATIC_LIBS})
    foreach(_cfdesktop_module IN LISTS CFDESKTOP_STATIC_LIBS)
        target_link_options(CFDesktop_shared PRIVATE "/WHOLEARCHIVE:$<TARGET_FILE:${_cfdesktop_module}>")
    endforeach()
elseif(CMAKE_CXX_COMPILER_ID MATCHES "GNU|Clang" AND NOT APPLE)
    target_link_libraries(CFDesktop_shared PRIVATE
        "-Wl,--whole-archive"
        ${CFDESKTOP_STATIC_LIBS}
        "-Wl,--no-whole-archive"
    )
else()
    target_link_libraries(CFDesktop_shared PRIVATE ${CFDESKTOP_STATIC_LIBS})
endif()

target_link_libraries(CFDesktop_shared PUBLIC
    Qt6::Core
    Qt6::Gui
    Qt6::Widgets
)
# QuarkWidgets::quarkwidgets is PUBLIC so the thin EXE can include the
# QApplication subclass (MaterialApplication) it instantiates in main.cpp.
target_link_libraries(CFDesktop_shared
PRIVATE
    cfbase
    cflogger
PUBLIC
    QuarkWidgets::quarkwidgets
)

if(WIN32)
    target_link_libraries(CFDesktop_shared PUBLIC
        wbemuuid PowrProf pdh psapi
    )
endif()

add_library(CFDesktop::lib ALIAS CFDesktop_shared)

# ============================================================
# Main executable — thin shell that calls into the DLL
# ============================================================
add_executable(CFDesktop main.cpp)
target_link_libraries(CFDesktop PRIVATE CFDesktop_shared cfipc)

log_info("Desktop Buildings" "Configuring Desktop Buildings Done")

log_module_start("example")
add_subdirectory("example")
log_module_end("example")

# Enable CTest at the top level so CTestTestfile.cmake is generated for the
# build root (enable_testing() inside test/CMakeLists.txt only covers that scope).
enable_testing()

# Log test module start
log_module_start("test")
add_subdirectory(test)
# Log test module end
log_module_end("test")

# ============================================================
# Bundled desktop apps (imported from CFDeskit via git subtree)
# ============================================================
if(CFDESKTOP_BUILD_APPS)
    log_module_start("apps")
    add_subdirectory(apps)
    log_module_end("apps")
endif()

# ============================================================
# Post-Build Setup (必须在所有 add_subdirectory 之后)
# ============================================================

# 生成 Windows 启动脚本 (如果使用 ExampleLauncher)
if(WIN32)
    log_info("Launcher" "Generating Windows launcher scripts")
    cf_generate_all_launchers()
endif()

# 设置共享 Qt 部署 (Windows)
if(WIN32)
    log_info("QtDeploy" "Setting up shared Qt deployment")
    cf_setup_shared_qt_deployment()
endif()

# ============================================================
# Final Configuration Summary
# ============================================================
log_build_summary_table()

log_info("Final" "Configuration Ends! You can try to build now!")