# Pothole Detection Dataset

## Download Instructions

### Option 1: Kaggle CLI
```bash
pip install kaggle
kaggle datasets download -d atikur0786/pothole-detection-yolov8
unzip pothole-detection-yolov8.zip -d pothole_dataset
```

### Option 2: Manual Download
1. Go to: https://www.kaggle.com/datasets/atikur0786/pothole-detection-yolov8
2. Download and extract to this directory as `pothole_dataset/`

### Expected Structure
```
dataset/
  pothole_dataset/
    images/
      train/    (1581 images)
      val/      (396 images)
    labels/
      train/    (YOLO format .txt files)
      val/
```

### Dataset Info
- **Images**: 1977 annotated road images
- **Format**: YOLO (normalized bounding box coordinates)
- **Classes**: Pothole, Crack
- **License**: CC0 Public Domain
