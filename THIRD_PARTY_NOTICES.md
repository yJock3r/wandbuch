# Verwendete Fremdkomponenten

## MobileSAM (Bild-Encoder) – models/sam-encoder.onnx
- Quelle: https://github.com/ChaoningZhang/MobileSAM (ONNX-Export von AnyLabeling)
- Lizenz: Apache License 2.0
- Für die App gewichtsquantisiert (MatMul, uint8).

## Segment Anything (Masken-Decoder) – models/sam-decoder.onnx
- Quelle: https://github.com/facebookresearch/segment-anything (ONNX-Export von AnyLabeling)
- Lizenz: Apache License 2.0
- Für die App gewichtsquantisiert (uint8).

## ONNX Runtime Web 1.31.1 – vendor/
- Quelle: https://github.com/microsoft/onnxruntime
- Lizenz: MIT License, Copyright (c) Microsoft Corporation
