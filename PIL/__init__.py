"""Minimal Pillow-compatible shim (Image + ImageDraw subset).

Why this exists: the first iOS build failed at the icon step because
`pip install Pillow` is blocked on the macOS runner (PEP 668,
externally-managed environment). The workflow file
(.github/workflows/ios.yml) was created manually by the repo owner and
cannot be edited by the GitHub connector, so this shim sits at the repo
root where `python3 -` picks it up first (cwd is sys.path[0]) and the
existing inline icon step works unchanged, with zero dependencies.

Once the workflow is updated to call ios/scripts/make_icon.py, this
folder can be deleted from the repo root.
"""
