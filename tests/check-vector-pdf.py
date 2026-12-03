"""Inspect locally exported PDFs. Requires pypdf and pypdfium2."""

import argparse
from pathlib import Path

from pypdf import PdfReader
from pypdfium2 import PdfDocument, raw


def check(path, phrases):
    reader = PdfReader(path)
    document = PdfDocument(path)
    fonts = set()
    extracted = []
    images = 0
    for index, page in enumerate(reader.pages):
        assert abs(float(page.mediabox.width) - 595.28) < 1, path
        assert abs(float(page.mediabox.height) - 841.89) < 1, path
        resources = page["/Resources"]
        for reference in resources["/Font"].values():
            font = reference.get_object()
            assert font.get("/ToUnicode"), (path, index)
            descriptor = font["/DescendantFonts"][0]["/FontDescriptor"]
            assert "/FontFile2" in descriptor or "/FontFile3" in descriptor, (path, index)
            fonts.add(str(font["/BaseFont"]).split("+")[-1])
        pdf_page = document[index]
        for image in pdf_page.get_objects(filter=[raw.FPDF_PAGEOBJ_IMAGE]):
            left, bottom, right, top = image.get_bounds()
            assert right - left < 540 or top - bottom < 740, (path, index, "full-page raster")
            images += 1
        text = pdf_page.get_textpage().get_text_range()
        assert len(text.strip()) > 50, (path, index, "no digital text")
        extracted.append(text)
    full_text = "\n".join(extracted)
    for phrase in phrases:
        assert phrase in full_text, (path, "could not extract", phrase)
    assert any("IBMPlexSansArabic" in name for name in fonts), (path, fonts)
    assert any("NotoKufiArabic" in name for name in fonts), (path, fonts)
    print(f"{path.name}: {len(reader.pages)} pages, {len(fonts)} embedded fonts, {images} illustrations")


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("files", nargs="+", type=Path)
    parser.add_argument("--expect", action="append", default=[])
    args = parser.parse_args()
    for path in args.files:
        check(path, args.expect)


if __name__ == "__main__":
    main()
