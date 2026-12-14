// Full-severity Machado, Oliveira & Fernandes matrices on linear sRGB.
// Compare practice pairs in OKLab after clipping back into display gamut.
const simulations={
 typical:[1,0,0,0,1,0,0,0,1],
 protan:[.152286,1.052583,-.204868,.114503,.786281,.099216,-.003882,-.048116,1.051998],
 deutan:[.367322,.860646,-.227968,.280085,.672501,.047413,-.01182,.04294,.968881],
 tritan:[1.255528,-.076749,-.178779,-.078411,.930809,.147602,.004733,.691367,.3039]
}
function lab(hex,m){
 const rgb=hex.replace('#','').match(/../g).map(s=>{const x=parseInt(s,16)/255;return x<=.04045?x/12.92:((x+.055)/1.055)**2.4})
 const [r,g,b]=[0,3,6].map(i=>Math.min(1,Math.max(0,rgb.reduce((v,x,j)=>v+m[i+j]*x,0))))
 const l=Math.cbrt(.412221*r+.536333*g+.051446*b), a=Math.cbrt(.211903*r+.6807*g+.107397*b),s=Math.cbrt(.088302*r+.281719*g+.629979*b)
 return [.210454*l+.793618*a-.004072*s,1.977998*l-2.428592*a+.450594*s,.025904*l+.782772*a-.808676*s]
}
export function distances(colors){
 return Object.entries(simulations).map(([name,m])=>{
 const coords=colors.map(c=>lab(c,m))
 let min=Infinity,pair
 coords.forEach((a,i)=>coords.slice(0,i).forEach((b,j)=>{
 const dist=Math.hypot(...a.map((x,k)=>x-b[k]))
 if(dist<min){min=dist;pair=[colors[j],colors[i]]}
 }))
 return {name,min,pair}
 })
}
