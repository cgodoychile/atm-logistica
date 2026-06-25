const fs = require('fs');
const path = require('path');

const dir = path.join(__dirname, 'src', 'pages', 'viveros');
const files = fs.readdirSync(dir).filter(f => f.endsWith('.tsx'));

files.forEach(file => {
  if (file === 'Mesones.tsx' || file === 'ViveroDetails.tsx') return; // already done or no showForm

  const filePath = path.join(dir, file);
  let content = fs.readFileSync(filePath, 'utf8');

  // Check if showForm exists and is inline
  if (!content.includes('{showForm && (') || content.includes('fixed inset-0 z-50 flex items-center justify-center')) {
    return;
  }

  console.log('Refactoring ' + file);

  // 1. Replace wrapper
  // We need to match the opening div of the form.
  const oldWrapperRegex = /\{showForm && \(\s*<div className="bg-surface border border-border p-[^"]+ rounded-2xl mb-[^"]+ shadow-sm">\s*<h2 className="text-xl font-bold text-slate-900 mb-4">/g;
  
  const newWrapper = `{/* Modal Form */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm">
          <div className="bg-white rounded-2xl w-full max-w-3xl p-6 shadow-2xl border border-slate-200 max-h-[90vh] overflow-y-auto custom-scrollbar">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">`;
            
  content = content.replace(oldWrapperRegex, newWrapper);

  // 2. Replace the form class to have gap-6 instead of gap-4
  content = content.replace(/<form onSubmit={handleSave} className="grid grid-cols-1 ([^"]+) gap-4">/g, '<form onSubmit={handleSave} className="grid grid-cols-1 $1 gap-6">');

  // 3. Replace all input/select classes
  // "w-full bg-slate-50 border border-border rounded-lg px-4 py-2 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
  // to
  // "w-full bg-slate-50 border border-slate-200 rounded-lg px-4 py-3 text-slate-900 focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary"
  content = content.replace(/border-border rounded-lg px-4 py-2/g, 'border-slate-200 rounded-lg px-4 py-3');

  // 4. Update the buttons wrapper
  // <div className="md:col-span-full flex justify-end gap-2 mt-2"> or similar
  content = content.replace(/<div className="([^"]+) flex justify-end gap-2 mt-2">/g, '<div className="$1 flex justify-end gap-3 mt-4 pt-4 border-t border-slate-100">');

  // 5. Update cancel button
  // className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"
  content = content.replace(/className="px-4 py-2 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors"/g, 'className="px-6 py-2.5 rounded-lg text-slate-600 font-medium hover:bg-slate-100 transition-colors"');

  // 6. Update save button
  // className="disabled:opacity-50 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary\/90 transition-colors shadow-sm"
  content = content.replace(/className="(disabled:opacity-50 )?px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary\/90 transition-colors shadow-sm( disabled:opacity-50)?"/g, 'className="px-6 py-2.5 bg-primary text-white font-bold rounded-lg hover:bg-primary/90 transition-colors shadow-sm disabled:opacity-50"');

  // 7. Missing div closure? 
  // The original had:
  //         </div>
  //       )}
  // The new one has:
  //         </div>
  //       </div>
  //     )}
  // So we need to add an extra </div> before `)}` at the end of the form.
  const endFormRegex = /<\/form>\s*<\/div>\s*\)\}/g;
  content = content.replace(endFormRegex, '</form>\n          </div>\n        </div>\n      )}');

  fs.writeFileSync(filePath, content, 'utf8');
});
console.log('Done');
