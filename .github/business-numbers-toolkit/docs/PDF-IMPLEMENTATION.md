# PDF implementation

The standalone PDF writer embeds the full DejaVu Sans TTF under its included license. A generated Unicode-to-glyph map provides CID remapping and ToUnicode extraction, including non-BMP code points represented as UTF-16 surrogate pairs. This supports a wider multilingual set and tested emoji while keeping the app dependency-free and offline.

The font does not cover every Unicode block, notably CJK, and the writer does not perform complex script shaping. An unmapped glyph is rejected with a visible error; it is never silently replaced. PDF style/layout and browser/device downloads still need acceptance testing.

The PDF unit test generates a multi-page document. The staging verification also ran `pdftotext` against the generated file and extracted accented Latin, Greek, Cyrillic, currency symbols and a non-BMP emoji.
