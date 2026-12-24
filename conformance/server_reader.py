"""Read the browser's public JSON with the server implementation (analysis-core)."""

from copy import deepcopy

from analysis_core.public_result import build_public_result
from analysis_core.validate_output import validate_output


def check_server_preserves(public):
    """The server must keep everything except the top-level ``experimental`` object."""
    published = build_public_result(deepcopy(public))
    # Experiments add data here. A bare flag is not enough: the server would drop the
    # flag and read values whose meaning had changed.
    assert isinstance(public.get("experimental", {}), dict), (
        "experimental must map experiment names to their data"
    )
    assert "experimental" not in published, "the server published experimental data"
    public = {key: value for key, value in public.items() if key != "experimental"}
    changed = sorted(
        key
        for key in public.keys() | published.keys()
        if key not in public
        or key not in published
        or public[key] != published[key]
    )
    assert not changed, f"the server changed or dropped: {changed}"


def check_server_can_read(public):
    # build_public_result alone turns an unrelated format into an empty report,
    # so the structural check has to come first.
    assert validate_output(public) == []
    check_server_preserves(public)
