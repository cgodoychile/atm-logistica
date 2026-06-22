import sys
from PIL import Image
from collections import Counter

def get_dominant_colors(image_path, num_colors=3):
    try:
        img = Image.open(image_path)
        img = img.convert('RGB')
        img.thumbnail((100, 100)) # resize for faster processing
        
        pixels = list(img.getdata())
        
        # Filter out white/near-white and transparent/black backgrounds
        valid_pixels = []
        for r, g, b in pixels:
            # Exclude very dark/black and very light/white pixels
            if not ((r > 240 and g > 240 and b > 240) or (r < 15 and g < 15 and b < 15)):
                valid_pixels.append((r, g, b))
                
        if not valid_pixels:
            valid_pixels = pixels
            
        counts = Counter(valid_pixels)
        dominant = counts.most_common(num_colors)
        
        for (r, g, b), count in dominant:
            hex_color = "#{:02x}{:02x}{:02x}".format(r, g, b)
            print(f"Color: {hex_color} (RGB: {r},{g},{b}) - Count: {count}")
            
    except Exception as e:
        print(f"Error: {e}")

get_dominant_colors(sys.argv[1])
