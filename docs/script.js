"use strict";
const previews = {
 literary: {file:"editor-literary.webp",alt:"Literary Chic writing view, with a locked reference draft and an editable draft with a ghost layer",caption:"Warm paper. Thoughtful margins. Room to think."},
 terminal: {file:"editor-terminal.webp",alt:"Digital Terminal writing view, with phosphor-green text and an onion-skin drafting layer",caption:"Low light. Clear focus. A fresh buffer."},
 frutiger: {file:"editor-lab.webp",alt:"Aqua Lab writing view, with a clear blue and glass atmosphere and both drafting layers",caption:"Open skies. Clear glass. A brighter perspective."},
 metro: {file:"editor-metro.webp",alt:"Frutiger Metro writing view, with bold colour and geometric accents around the dual-pane editor",caption:"Bright ideas. Bold shapes. Make it yours."}
};
for(const button of document.querySelectorAll('[data-preview]')) button.addEventListener('click',()=>{
 const preview=previews[button.dataset.preview];if(!preview)return;
 const image=document.getElementById('studio-image');image.src=`assets/${preview.file}`;image.alt=preview.alt;
 document.getElementById('studio-caption').textContent=preview.caption;
 for(const item of document.querySelectorAll('[data-preview]')) item.setAttribute('aria-pressed',String(item===button));
});
