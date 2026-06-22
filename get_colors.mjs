import { Jimp } from 'jimp';

async function main() {
  try {
    const image = await Jimp.read('public/logo.png');
    const colors = {};
    
    image.scan(0, 0, image.bitmap.width, image.bitmap.height, function(x, y, idx) {
      const r = this.bitmap.data[idx + 0];
      const g = this.bitmap.data[idx + 1];
      const b = this.bitmap.data[idx + 2];
      const a = this.bitmap.data[idx + 3];
      
      if (a < 50) return; // ignore transparent
      // ignore pure black/white
      if (r < 20 && g < 20 && b < 20) return;
      if (r > 240 && g > 240 && b > 240) return;

      const hex = '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
      colors[hex] = (colors[hex] || 0) + 1;
    });

    const sorted = Object.entries(colors).sort((a, b) => b[1] - a[1]);
    console.log("Top colors:");
    for (let i = 0; i < 5 && i < sorted.length; i++) {
      console.log(`${sorted[i][0]} (Count: ${sorted[i][1]})`);
    }
  } catch (err) {
    console.error(err);
  }
}

main();
