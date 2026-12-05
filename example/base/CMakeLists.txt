# NOTE: the policy_chain common example now lives in vendored aex (third_party/aex/example).

log_info("Example Base" "Start From System Configurations")
add_subdirectory(system)

log_info("Example Base" "Start From Device Configurations")
add_subdirectory(device)

log_info("Example Base" "Done!")