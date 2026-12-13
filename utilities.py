import time
import comfy.model_management


# ==============================================================================
# UNIVERSAL ANY TYPE HELPER FOR PASS-THROUGH SOCKETS
# ==============================================================================
class AnyType(str):
    """Universal wildcard type allowing a socket to connect to any ComfyUI data type."""

    def __ne__(self, __value: object) -> bool:
        return False


ANY_TYPE = AnyType("*")


# ==============================================================================
# EXECUTION DELAY NODE CLASS
# ==============================================================================
class Delay_Node:

    """Utility node that pauses workflow execution for a specified duration before passing data through."""

    DESCRIPTION = "Delays workflow execution by a specified number of seconds (0-99s) while supporting cancellation."

    @classmethod
    def INPUT_TYPES(cls):
        return {
            "required": {
                "any_input": (ANY_TYPE, {}),
                "delay_seconds": (
                    "FLOAT",
                    {
                        "default": 1.0,
                        "min": 0.0,
                        "max": 99.0,
                        "step": 0.1,
                    },
                ),
            },
        }

    RETURN_TYPES = (ANY_TYPE,)
    RETURN_NAMES = ("any_output",)
    FUNCTION = "execute_delay"
    CATEGORY = "ADN/Utilities"

    def execute_delay(self, any_input, delay_seconds):
        duration = max(0.0, min(99.0, float(delay_seconds)))
        if duration <= 0.0:
            return (any_input,)

        end_time = time.monotonic() + duration
        while True:
            # Check if the user clicked Cancel in the ComfyUI interface
            comfy.model_management.throw_exception_if_processing_interrupted()

            remaining = end_time - time.monotonic()
            if remaining <= 0.0:
                break

            # Sleep in short slices (max 0.1s) to keep cancellation responsive
            time.sleep(min(0.1, remaining))

        return (any_input,)

    @classmethod
    def IS_CHANGED(cls, any_input, delay_seconds):
        # Force re-execution whenever this node is evaluated in a workflow
        return float("nan")


# ==============================================================================
# COMFYUI NODE REGISTRATION MAPPINGS
# ==============================================================================
NODE_CLASS_MAPPINGS = {
    "ADN_Delay_Node": Delay_Node,
}

NODE_DISPLAY_NAME_MAPPINGS = {
    "ADN_Delay_Node": "Delay (ADN)",
}
