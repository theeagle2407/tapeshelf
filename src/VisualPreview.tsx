import {useMemo,useState} from 'react';
import {reconstructDocument,previewDocument} from './lib/visual-preview';
export default function VisualPreview({html}:{html:string}){
 const [open,setOpen]=useState(false);
 const view=useMemo(()=>open?reconstructDocument(html):null,[html,open]);
 return <div className="visual-preview"><button className="secondary small-button" aria-expanded={open} onClick={()=>setOpen(v=>!v)}>{open?'Close page preview':'Preview page content'}</button>{view&&<><p className="tiny muted">Static reconstruction of hash-matched HTML. Original styles, scripts, images, links and interactive controls are disabled. This is not a live website or a safety certification.</p>{view.truncated&&<p className="tiny muted">Preview limited to 3,500 nodes and 40 levels.</p>}{view.markup.trim()?<iframe title="Isolated static page preview" sandbox="" referrerPolicy="no-referrer" srcDoc={previewDocument(view.markup)}/>:<p className="muted small">No static content to display. This page may require JavaScript to render.</p>}</>}</div>;
}
