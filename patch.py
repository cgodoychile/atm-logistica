import os
import re

directory = "C:/Users/Admin/Desktop/ATM/src/pages/viveros"

for filename in os.listdir(directory):
    if not filename.endswith(".tsx") or filename in ["ViverosList.tsx", "Mesones.tsx", "Etiquetas.tsx", "Informes.tsx"]:
        continue
    filepath = os.path.join(directory, filename)
    with open(filepath, "r", encoding="utf-8") as f:
        content = f.read()

    if "toast" in content:
        continue

    # 1. Add import toast
    content = re.sub(r"(import .* from 'react-router-dom';)", r"\1\nimport toast from 'react-hot-toast';", content)
    
    # 2. Add isSubmitting state next to loading or showForm
    content = re.sub(r"(const \[showForm, setShowForm\] = useState\(false\);)", r"\1\n  const [isSubmitting, setIsSubmitting] = useState(false);", content)

    # 3. Patch handleSave
    # Find handleSave start and end
    # We will just replace it with a regex that wraps the inner block
    handle_save_pattern = r"(const handleSave = async \(e: React.FormEvent\) => \{\n\s*e.preventDefault\(\);\n)([\s\S]*?)(setShowForm\(false\);\n\s*load.*?;\n\s*\};)"
    
    def repl_save(match):
        start = match.group(1)
        inner = match.group(2)
        end = match.group(3)
        # Indent inner lines
        inner_indented = "\n".join(["      " + line.strip() if line.strip() else "" for line in inner.split("\n")])
        new_body = f"""    setIsSubmitting(true);
    try {{
{inner}      toast.success('Guardado correctamente');
      {end.replace('};', '')}
    }} catch (error: any) {{
      toast.error(error.message || 'Error al guardar');
    }} finally {{
      setIsSubmitting(false);
    }}
  }};"""
        return start + new_body

    content = re.sub(handle_save_pattern, repl_save, content)

    # 4. Patch handleDelete (if exists)
    handle_delete_pattern = r"(const handleDelete = async \(id: string\) => \{\n\s*if \(window.confirm\([^)]+\)\) \{\n)([\s\S]*?)(    \}\n  \};)"
    def repl_delete(match):
        start = match.group(1)
        inner = match.group(2)
        end = match.group(3)
        new_body = f"""      try {{
{inner}        toast.success('Eliminado correctamente');
      }} catch (error: any) {{
        toast.error('Error al eliminar');
      }}
{end}"""
        return start + new_body
    content = re.sub(handle_delete_pattern, repl_delete, content)

    # 5. Patch button
    btn_pattern = r"(<button \n\s*type=\"submit\" \n\s*className=\"px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm\"\n\s*>)\n\s*([^<]+)\n\s*</button>"
    def repl_btn(match):
        start = match.group(1).replace('className="', 'disabled={isSubmitting}\n                className="disabled:opacity-50 ')
        inner = match.group(2).strip()
        return f"{start}\n                {{isSubmitting ? 'Guardando...' : ({inner})}}\n              </button>"
    content = re.sub(btn_pattern, repl_btn, content)

    # Sometimes the button might be on one line
    btn_pattern_2 = r"<button type=\"submit\" className=\"px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm\">\n\s*(.*?)\n\s*</button>"
    def repl_btn_2(match):
        inner = match.group(1).strip()
        return f"<button type=\"submit\" disabled={{isSubmitting}} className=\"px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50\">\n                {{isSubmitting ? 'Guardando...' : ({inner})}}\n              </button>"
    content = re.sub(btn_pattern_2, repl_btn_2, content)

    with open(filepath, "w", encoding="utf-8") as f:
        f.write(content)

print("Patch complete")
