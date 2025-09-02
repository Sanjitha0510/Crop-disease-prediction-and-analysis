import os
import sys
import json
import tensorflow as tf
import numpy as np
from PIL import Image
import pandas as pd
import cv2
import matplotlib.pyplot as plt
from tensorflow.keras.preprocessing import image
from gtts import gTTS

os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
os.environ['TF_ENABLE_ONEDNN_OPTS'] = '0'

sys.stdout.reconfigure(encoding='utf-8')
class_labels_rice_wheat = ['rice','wheat']
class_labels_rice = ['bacterial_leaf_blight', 'bacterial_leaf_streak', 'bacterial_panicle_blight', 'blast', 'brown_spot', 'dead_heart', 'downy_mildew', 'hispa', 'normal', 'tungro']
class_labels_wheat = ['Brown_Rust', 'Healthy', 'Loose_Smut', 'Septoria', 'Yellow_Rus']
class_names_other = ['Apple Apple scab', 'Apple Black rot', 'Apple Cedar apple rust', 'Apple healthy', 'Blueberry healthy', 'Cherry Powdery mildew', 'Cherry healthy', 'Corn Cercospora leaf spot Gray leaf spot', 'Corn Common rust', 'Corn Northern Leaf Blight', 'Corn healthy', 'Grape Black rot', 'Grape Esca (Black Measles)', 'Grape Leaf blight (Isariopsis Leaf Spot)', 'Grape healthy', 'Orange Haunglongbing (Citrus greening)', 'Peach Bacterial spot', 'Peach healthy', 'Pepper, bell Bacterial spot', 'Pepper, bell healthy', 'Potato Early blight', 'Potato Late blight', 'Potato healthy', 'Raspberry healthy', 'Soybean healthy', 'Squash Powdery mildew', 'Strawberry Leaf scorch', 'Strawberry healthy', 'Tomato Bacterial spot', 'Tomato Early blight', 'Tomato Late blight', 'Tomato Leaf Mold', 'Tomato Septoria leaf spot', 'Tomato Spider mites Two-spotted spider mite', 'Tomato Target Spot', 'Tomato Tomato Yellow Leaf Curl Virus', 'Tomato Tomato mosaic virus', 'Tomato healthy']

if len(sys.argv) < 2:
    sys.exit(1)

image_path = sys.argv[1]

RICE_MODEL_PATH = "efficientnetb4_rice_model.h5"
WHEAT_MODEL_PATH = "wheat_model.h5"
RICE_WHEAT_MODEL_PATH = "best.h5"
OTHER_MODEL_PATH = "efficientnetb4_crop_model.h5"

try:
    rice_model = tf.keras.models.load_model(RICE_MODEL_PATH, compile=False)
    wheat_model = tf.keras.models.load_model(WHEAT_MODEL_PATH, compile=False)
    rice_wheat_model = tf.keras.models.load_model(RICE_WHEAT_MODEL_PATH, compile=False)
    other_model = tf.keras.models.load_model(OTHER_MODEL_PATH,compile=False)
    
except Exception as e:
    print(json.dumps({"error": f"Error loading model: {str(e)}"}, ensure_ascii=False))
    sys.exit(1)

def generate_audio(text, language_code, output_path):
    try:
        tts = gTTS(text=text, lang=language_code, slow=False)
        tts.save(output_path)
        return output_path
    except Exception as e:
        print(f"Error generating audio: {e}")
        return None

def preprocess_image(image_path, x):
    try:
        img = Image.open(image_path)
        img = img.convert("RGB")
        img = img.resize((x, x))
        img = np.array(img) / 255.0
        img = np.expand_dims(img, axis=0)
        return img
    except Exception as e:
        print(json.dumps({"error": f"Error preprocessing image: {str(e)}"}, ensure_ascii=False))
        sys.exit(1)

def generate_gradcam(model, img_array, class_idx=None):
    last_conv_layer_name = [layer.name for layer in model.layers if isinstance(layer, tf.keras.layers.Conv2D)][-1]
    grad_model = tf.keras.models.Model(model.inputs, [model.get_layer(last_conv_layer_name).output, model.output])

    with tf.GradientTape() as tape:
        conv_outputs, predictions = grad_model(img_array)  # Forward pass
        if class_idx is None:
            class_idx = np.argmax(predictions[0])  # Predicted class
        output = predictions[:, class_idx]  # Predicted score for the target class

    # Compute gradients of the target class with respect to the feature map
    grads = tape.gradient(output, conv_outputs)

    # Compute the pooled gradients across the width and height dimensions
    pooled_grads = tf.reduce_mean(grads, axis=(0, 1, 2))

    # Multiply the pooled gradients by the activations
    conv_outputs = conv_outputs[0]  # First image in batch
    conv_outputs = conv_outputs.numpy()
    pooled_grads = pooled_grads.numpy()

    for i in range(pooled_grads.shape[-1]):
        conv_outputs[:, :, i] *= pooled_grads[i]

    # Generate heatmap by averaging along the channels and applying ReLU
    heatmap = np.mean(conv_outputs, axis=-1)
    heatmap = np.maximum(heatmap, 0)  # ReLU
    heatmap /= np.max(heatmap)  # Normalize heatmap

    return heatmap, class_idx

def display_gradcam(img_path, heatmap, output_path, alpha=0.4):
    img = cv2.imread(img_path)
    img = cv2.resize(img, (256, 256))

    heatmap = cv2.resize(heatmap, (256, 256))
    heatmap = np.uint8(255 * heatmap)
    heatmap = cv2.applyColorMap(heatmap, cv2.COLORMAP_JET)

    heatmap = cv2.normalize(heatmap, None, alpha=0, beta=255, norm_type=cv2.NORM_MINMAX)

    superimposed_img = cv2.addWeighted(heatmap, alpha, img, 1 - alpha, 0)

    # Save the Grad-CAM image
    cv2.imwrite(output_path, superimposed_img)

    return output_path

def crop_center(image_path, output_path, crop_width, crop_height):
    with Image.open(image_path) as img:
        width, height = img.size
        left = (width - crop_width) // 2
        top = (height - crop_height) // 2
        right = (width + crop_width) // 2
        bottom = (height + crop_height) // 2

        cropped_img = img.crop((left, top, right, bottom))
        if cropped_img.mode == 'RGBA':
            cropped_img = cropped_img.convert('RGB')
        cropped_img.save(output_path,'JPEG')
        cropped_img.save(output_path)


def preprocess_image1(img_path, target_size=(380, 380)):
    img = image.load_img(img_path, target_size=target_size)
    img_array = image.img_to_array(img)
    img_array = np.expand_dims(img_array, axis=0)  
    return img_array

image1 = preprocess_image(image_path, 256)
image2 = preprocess_image(image_path, 256)
image3 = preprocess_image(image_path, 380)

try:
    img_array = preprocess_image1(image_path)
    
    crop_prediction = rice_wheat_model.predict(img_array)[0][0]
    print(crop_prediction)
    if crop_prediction > 0.2:  
        crop_predicted_class = 1
        confidence = crop_prediction * 100  # Convert to percentage
    else:
        crop_predicted_class = 0
        confidence = (1 - crop_prediction) * 100 

    if crop_predicted_class < len(class_labels_rice_wheat):
        crop = class_labels_rice_wheat[crop_predicted_class]
        print(crop)
        if crop == 'rice':
            # Check if the image size exceeds 256x256
            original_img = Image.open(image_path)
            if original_img.size[0] > 256 or original_img.size[1] > 256:
                cropped_img_path = "./cropped_image_rice.jpg"
                crop_center(image_path, cropped_img_path, 256, 256)
                image2 = preprocess_image(cropped_img_path, 256)

            heatmap, predicted_class = generate_gradcam(rice_model, image2)
            heatmap_path = display_gradcam(image_path, heatmap, "gradcam_rice.jpg")
            rice_prediction = rice_model.predict(image2)
            rice_predicted_class = np.argmax(rice_prediction[0])

            if rice_predicted_class < len(class_labels_rice):
                result = {
                    "crop": str(crop),
                    "predicted_class": str(class_labels_rice[rice_predicted_class]),
                    "heatmap": heatmap_path
                }
            else:
                result = {
                    "error": f"Predicted index {rice_predicted_class} is out of bounds for class labels"
                }

        elif crop == 'wheat':
            # Check if the image size exceeds 256x256
            original_img = Image.open(image_path)
            if original_img.size[0] > 256 or original_img.size[1] > 256:
                cropped_img_path = "./cropped_image_wheat.jpg"
                crop_center(image_path, cropped_img_path, 256, 256)
                image3 = preprocess_image(cropped_img_path, 380)

            heatmap, predicted_class = generate_gradcam(wheat_model, image3)
            heatmap_path = display_gradcam(image_path, heatmap, "gradcam_wheat.jpg")
            wheat_prediction = wheat_model.predict(image3)
            wheat_predicted_class = np.argmax(wheat_prediction[0])

            if wheat_predicted_class < len(class_labels_wheat):
                result = {
                    "crop": str(crop),
                    "predicted_class": str(class_labels_wheat[wheat_predicted_class]),
                    "heatmap": heatmap_path
                }
            else:
                result = {
                    "error": f"Predicted index {wheat_predicted_class} is out of bounds for class labels"
                }
        elif crop == 'other':
            original_img = Image.open(image_path)
            original_img = Image.open(image_path)
            if original_img.size[0] > 256 or original_img.size[1] > 256:
                cropped_img_path = "./cropped_image_wheat.jpg"
                crop_center(image_path, cropped_img_path, 256, 256)
                image1 = preprocess_image(cropped_img_path, 256)

            heatmap, predicted_class = generate_gradcam(other_model, image1)
            heatmap_path = display_gradcam(image_path, heatmap, "gradcam_wheat.jpg")
            other_prediction = other_model.predict(image1)
            other_predicted_class = np.argmax(other_prediction[0])
            if other_predicted_class < len(class_names_other):
                out = str(class_names_other[other_predicted_class])
                outl = out.split(' ')
                result = {
                    "crop": outl[0],
                    "predicted_class": ' '.join(outl[1:]),
                    "heatmap": heatmap_path
                }
            else:
                result = {
                    "error": f"Predicted index {other_predicted_class} is out of bounds for class labels"
                }
    print(json.dumps(result, ensure_ascii=False))

except Exception as e:
    print(json.dumps({"error": f"Error during prediction: {str(e)}"}, ensure_ascii=False))

result = json.dumps(result, ensure_ascii=False)
