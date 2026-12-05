# Calculator parser unit tests (ported from CFDesktop's test/desktop/calculator).
# 15 cases covering basic arithmetic, precedence, unary negation, functions,
# nesting, edge cases, and error throws.
add_gtest_executable(
    TEST_NAME      apps_calculator_parser_test
    SOURCE_FILE    parser_test.cpp
    LINK_LIBRARIES calculator_parser;Qt6::Core;GTest::gtest;GTest::gtest_main
    LABELS         "apps;unit;calculator"
    LOG_MODULE     apps_calculator
)
