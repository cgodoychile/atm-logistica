const fs = require('fs');
const path = require('path');

const directory = "C:/Users/Admin/Desktop/ATM/src/pages/viveros";

const files = fs.readdirSync(directory);

for (const filename of files) {
    if (!filename.endsWith(".tsx") || ["ViverosList.tsx", "Mesones.tsx", "Etiquetas.tsx", "Informes.tsx"].includes(filename)) {
        continue;
    }
    const filepath = path.join(directory, filename);
    let content = fs.readFileSync(filepath, "utf-8");

    if (content.includes("toast")) {
        continue;
    }

    // 1. Add import toast
    content = content.replace(/(import .* from 'react-router-dom';)/g, "$1\nimport toast from 'react-hot-toast';");
    if (!content.includes("react-hot-toast")) {
      // maybe no react-router-dom import
      content = content.replace(/(import {.*} from 'lucide-react';)/g, "$1\nimport toast from 'react-hot-toast';");
    }
    
    // 2. Add isSubmitting state next to loading or showForm
    content = content.replace(/(const \[showForm, setShowForm\] = useState\(false\);)/g, "$1\n  const [isSubmitting, setIsSubmitting] = useState(false);");
    // If showForm doesn't exist, try something else
    if (!content.includes("setIsSubmitting")) {
       content = content.replace(/(const \[loading, setLoading\] = useState\(true\);)/g, "$1\n  const [isSubmitting, setIsSubmitting] = useState(false);");
    }

    // 3. Patch handleSave
    const handleSaveRegex = /(const handleSave = async \(e: React\.FormEvent\) => \{\s*e\.preventDefault\(\);\s*)([\s\S]*?)(setShowForm\(false\);\s*load.*?\(\);\s*\};)/g;
    content = content.replace(handleSaveRegex, (match, start, inner, end) => {
        return `${start}    setIsSubmitting(true);
    try {
${inner}      toast.success('Guardado correctamente');
      ${end.replace('};', '')}
    } catch (error: any) {
      toast.error(error.message || 'Error al guardar');
    } finally {
      setIsSubmitting(false);
    }
  };`;
    });

    // 4. Patch handleDelete (if exists)
    const handleDeleteRegex = /(const handleDelete = async \(id: string\) => \{\s*if \(window\.confirm\([^)]+\)\) \{\s*)([\s\S]*?)(    \}\s*\};)/g;
    content = content.replace(handleDeleteRegex, (match, start, inner, end) => {
        return `${start}      try {
${inner}        toast.success('Eliminado correctamente');
      } catch (error: any) {
        toast.error('Error al eliminar');
      }
${end}`;
    });

    // 5. Patch button
    const btnRegex = /(<button\s*type="submit"\s*)(className="px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary\/90 transition-colors shadow-sm")(\s*>)\s*(.*?)\s*<\/button>/g;
    content = content.replace(btnRegex, (match, p1, p2, p3, p4) => {
        let innerText = p4.trim();
        if (innerText.startsWith('{editingId ?')) {
            // Already dynamic
            innerText = `isSubmitting ? 'Guardando...' : (${innerText})`;
        } else {
            innerText = `isSubmitting ? 'Guardando...' : '${innerText}'`;
        }
        return `${p1}disabled={isSubmitting}\n                ${p2.replace('className="', 'className="disabled:opacity-50 ')}${p3}\n                {${innerText}}\n              </button>`;
    });

    fs.writeFileSync(filepath, content, "utf-8");
}

console.log("Patch complete");
