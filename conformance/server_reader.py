"""Read the browser's public JSON with the server implementation (analysis-core)."""

from copy import deepcopy

from analysis_core.public_result import build_public_result
from analysis_core.validate_output import validate_output


def check_server_preserves(public):
    """The server must publish the browser's report without losing or changing anything."""
    published = build_public_result(deepcopy(public))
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
