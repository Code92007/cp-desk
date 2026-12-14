"""Build the VSIX from a fixed list of files. Run npm ci first."""
import hashlib
import json
from pathlib import Path
import xml.etree.ElementTree as ET
from xml.sax.saxutils import escape
import zipfile

ROOT = Path(__file__).resolve().parents[1]
PKG = json.loads((ROOT / "package.json").read_text(encoding="utf-8"))
VERSION = PKG["version"]
FILES = [
    "README.md", "LICENSE", "package.json",
    "compiler.js", "extension.js", "judge.js", "panel.js", "problems.js",
    "node_modules/parse5/package.json", "node_modules/parse5/lib/**/*.js",
    "node_modules/markdown-it/dist/markdown-it.min.js",
    "node_modules/katex/dist/katex.min.css", "node_modules/katex/dist/katex.min.js",
    "node_modules/katex/dist/fonts/*.woff2",
]
TYPES = {
    "vsixmanifest": "text/xml", "json": "application/json", "js": "application/javascript",
    "md": "text/markdown", "css": "text/css", "woff2": "font/woff2", "txt": "text/plain",
}


def manifest():
    return f'''<?xml version="1.0" encoding="utf-8"?>
<PackageManifest Version="2.0.0" xmlns="http://schemas.microsoft.com/developer/vsx-schema/2011">
  <Metadata>
    <Identity Language="en-US" Id="{PKG['name']}" Version="{VERSION}" Publisher="{PKG['publisher']}"/>
    <DisplayName>{escape(PKG["displayName"])}</DisplayName>
    <Description xml:space="preserve">{escape(PKG["description"])}</Description>
    <Categories>Other</Categories>
    <Properties>
      <Property Id="Microsoft.VisualStudio.Code.Engine" Value="{PKG['engines']['vscode']}"/>
      <Property Id="Microsoft.VisualStudio.Code.ExtensionKind" Value="workspace"/>
      <Property Id="Microsoft.VisualStudio.Code.ExecutesCode" Value="true"/>
      <Property Id="Microsoft.VisualStudio.Services.Links.Source" Value="{PKG['homepage']}"/>
    </Properties>
  </Metadata>
  <Installation><InstallationTarget Id="Microsoft.VisualStudio.Code"/></Installation>
  <Dependencies/>
  <Assets>
    <Asset Type="Microsoft.VisualStudio.Code.Manifest" Path="extension/package.json" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.Details" Path="extension/README.md" Addressable="true"/>
    <Asset Type="Microsoft.VisualStudio.Services.Content.License" Path="extension/LICENSE" Addressable="true"/>
  </Assets>
</PackageManifest>'''


def build():
    files = {}
    for pattern in FILES + [f"node_modules/{pkg}/LICENSE" for pkg in PKG["dependencies"]]:
        matches = list(ROOT.glob(pattern))
        if not matches:
            raise FileNotFoundError(f"Missing {pattern}. Run npm ci first.")
        for file in matches:
            file.resolve().relative_to(ROOT)
            files["extension/" + file.relative_to(ROOT).as_posix()] = file.read_bytes()

    if "extension/node_modules/parse5/lib/index.js" not in files:
        raise ValueError("Missing parse5 entry point")
    files["extension.vsixmanifest"] = manifest().encode()
    ET.fromstring(files["extension.vsixmanifest"])
    types = ET.Element("Types", xmlns="http://schemas.openxmlformats.org/package/2006/content-types")
    for ext, mime in TYPES.items():
        ET.SubElement(types, "Default", Extension=ext, ContentType=mime)
    for name in files:
        if name.endswith("/LICENSE"):
            ET.SubElement(types, "Override", PartName="/" + name, ContentType="text/plain")
    files["[Content_Types].xml"] = ET.tostring(types, encoding="utf-8", xml_declaration=True)

    dest = ROOT / "dist" / f"cp-desk-{VERSION}.vsix"
    dest.parent.mkdir(exist_ok=True)
    with zipfile.ZipFile(dest, "w") as z:
        for name, data in sorted(files.items()):
            info = zipfile.ZipInfo(name)
            info.external_attr = 0o100644 << 16
            z.writestr(info, data, compress_type=zipfile.ZIP_DEFLATED)
    print(hashlib.sha256(dest.read_bytes()).hexdigest(), dest.name)


if __name__ == "__main__":
    build()
