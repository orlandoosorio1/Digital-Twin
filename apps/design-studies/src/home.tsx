import * as d from './content'
import {useDesign,href} from './design'
import {Caption,Key,Opener} from './elements'
import {Globe,Teams,globeNote} from './drawings'
export function Figures(){
 return <dl className="figures">{d.figures.map(([label,value,...notes])=><div key={label}><dt>{label}</dt><dd><b className="display">{value}</b>{notes.map(note=><p key={note}>{note}</p>)}</dd></div>)}</dl>
}
export function Closing(){
 const k=useDesign()
 return <nav aria-label="Records" className="closing"><a href={href(k,'people')}>People</a><a href={href(k,'engagement')}>Engagements</a><a href={href(k,'person')+'#part2'}>Systems</a><a href={href(k,'statement')}>Documents</a></nav>
}
export function Home(){
 return <>
 <h1>{d.firm}</h1>
 <figure className="opening"><div className="lead"><div>{d.asOf}</div><b className="display">{d.headcount}</b><p>people work across {d.groups.length} departments at Osorio.</p><Caption i={1}>{globeNote} Each dot represents one employee, grouped from top to bottom.</Caption></div>
 <Globe/><div className="departmentList"><h3>Department headcount</h3><Key/></div></figure>
 <section><Opener i={1} title="Firm figures"/><Figures/></section>
 <section><Opener i={2} title="Client engagements"/><Teams/></section>
 <Closing/></>
}
