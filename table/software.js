/* Portable triangle pipeline for browsers without a WebGL context.
 * Same scene graph, geometry, UV maps, camera and ray picking as the GPU path.
 * Only draw when something changes. The depth buffer is in NDC space.
 */
function softwareTable(canvas){
  const ctx=canvas.getContext('2d',{alpha:false})
  let width,height,color,z,u32,ratio=1,lamp=null
  const images=new WeakMap(),T=THREE
  const pv=new T.Matrix4(),matrix=new T.Matrix4(),nm=new T.Matrix3(),eye=new T.Vector3()
  function image(t){
    if(images.has(t))return images.get(t)
    const source=t.image
    const target=document.createElement('canvas'),factor=Math.min(1,1280/source.width,1110/source.height)
    target.width=Math.round(source.width*factor);target.height=Math.round(source.height*factor)
    const context=target.getContext('2d')
    context.imageSmoothingEnabled=true;context.imageSmoothingQuality='high'
    context.drawImage(source,0,0,target.width,target.height)
    const img=context.getImageData(0,0,target.width,target.height)
    const data={width:target.width,height:target.height,pixels:new Uint32Array(img.data.buffer),u:t.repeat.x,v:t.repeat.y}
    images.set(t,data)
    return data
  }
  function paint(mesh){
    const m=mesh.material
    if(m.visible===false)return
    const img=m.map?image(m.map):null
    const tint=m.color.getHex(T.SRGBColorSpace)
    const rr=tint>>16,gg=tint>>8&255,bb=tint&255
    const geo=mesh.geometry,att=geo.attributes,p=att.position.array,uv=att.uv?.array,n=att.normal.array
    const count=att.position.count,idx=geo.index?.array
    const v=new Float32Array(count*8)
    const a=matrix.multiplyMatrices(pv,mesh.matrixWorld).elements,b=nm.getNormalMatrix(mesh.matrixWorld).elements
    eye.setFromMatrixPosition(mesh.matrixWorld).sub(cameraPosition).normalize().negate()
    const light=mesh.material.isMeshBasicMaterial?0:1
    // Approximate the night rig once per piece. Keep unlit art, the
    // window and the bulb at their printed colours.
    let red=1,green=.98,blue=.94
    if(lamp&&light){
      const pos=mesh.matrixWorld.elements
      const dx=pos[12]-lamp.x,dy=pos[13]-lamp.y,dz=pos[14]-lamp.z
      const warm=Math.min(1,7/(2+dx*dx+dy*dy+dz*dz))
      red=.72+.56*warm;green=.826+.19*warm;blue=.96-.16*warm
    }
    const emission=m.emissiveMap?m.emissiveIntensity:0
    for(let i=0,j=0,k=0;i<count;i++,j+=3,k+=8){
      const x=p[j],y=p[j+1],z=p[j+2]
      const w=1/(x*a[3]+y*a[7]+z*a[11]+a[15])
      v[k]=((x*a[0]+y*a[4]+z*a[8]+a[12])*w*.5+.5)*width
      v[k+1]=(.5-(x*a[1]+y*a[5]+z*a[9]+a[13])*w*.5)*height
      v[k+2]=(x*a[2]+y*a[6]+z*a[10]+a[14])*w
      v[k+3]=w
      if(img){v[k+4]=uv[i*2]*w*img.u;v[k+5]=(1-uv[i*2+1])*w*img.v}
      if(light){
        const nx=n[j],ny=n[j+1],nz=n[j+2]
        const X=nx*b[0]+ny*b[3]+nz*b[6],Y=nx*b[1]+ny*b[4]+nz*b[7],Z=nx*b[2]+ny*b[5]+nz*b[8]
        const inv=1/(Math.sqrt(X*X+Y*Y+Z*Z)||1)
        const f=(-.44*X+.84*Y-.31*Z)*inv
        v[k+6]=.55+.42*Math.max(f,0)+.1*Y*inv+emission
        const fres=Math.max(0,1-Math.abs(X*eye.x+Y*eye.y+Z*eye.z)*inv)
        const spec=Math.max(0,(-.388*X+.864*Y+.317*Z)*inv)
        v[k+7]=m.envMap?Math.pow(spec,34)*110+fres*fres*60:0
      }else v[k+6]=1
    }
    const limit=idx?idx.length:count
    for(let k=0;k<limit;k+=3){
      const i=(idx?idx[k]:k)*8,j=(idx?idx[k+1]:k+1)*8,l=(idx?idx[k+2]:k+2)*8
      if(v[i+3]<0||v[j+3]<0||v[l+3]<0)continue
      const x=v[i],y=v[i+1],x1=v[j],y1=v[j+1],x2=v[l],y2=v[l+1]
      const area=(x1-x)*(y2-y)-(x2-x)*(y1-y)
      if(area>=-.0001)continue
      const left=Math.max(0,Math.floor(Math.min(x,x1,x2))),right=Math.min(width-1,Math.ceil(Math.max(x,x1,x2)))
      const top=Math.max(0,Math.floor(Math.min(y,y1,y2))),bottom=Math.min(height-1,Math.ceil(Math.max(y,y1,y2)))
      if(left>right||top>bottom)continue
      const dx1=(y2-y)/area,dy1=(x-x2)/area,dx2=(y-y1)/area,dy2=(x1-x)/area
      for(let row=top;row<=bottom;row++){
        let t=(left+.5-x)*dx1+(row+.5-y)*dy1,s=(left+.5-x)*dx2+(row+.5-y)*dy2
        for(let col=left,index=row*width+left;col<=right;col++,index++,t+=dx1,s+=dx2){
          const o=1-t-s
          if(o<-.000001||s<-.000001||t<-.000001)continue
          const zt=v[i+2]*o+v[j+2]*t+v[l+2]*s
          if(zt>z[index]+.00000002)continue
          const f=v[i+6]*o+v[j+6]*t+v[l+6]*s,add=v[i+7]*o+v[j+7]*t+v[l+7]*s
          let r=rr,g=gg,b=bb
          if(img){
            const w=1/(v[i+3]*o+v[j+3]*t+v[l+3]*s)
            const u=(v[i+4]*o+v[j+4]*t+v[l+4]*s)*w
            const vv=(v[i+5]*o+v[j+5]*t+v[l+5]*s)*w
            const px=(u-Math.floor(u))*(img.width-1),py=(vv-Math.floor(vv))*(img.height-1)
            const ix=px|0,iy=py|0,where=iy*img.width+ix
            const rgba=img.pixels[where]
            if(m.transparent){
              const a=1-(rgba>>>24)*m.opacity/255,old=u32[index]
              u32[index]=0xff000000|((old&255)*a)|(((old>>8&255)*a)<<8)|(((old>>16&255)*a)<<16)
              continue
            }
            const east=img.pixels[where+1],south=img.pixels[where+img.width],se=img.pixels[where+img.width+1]
            const rx=px-ix,ry=py-iy,sw=(1-rx)*ry,ne=rx*(1-ry),nw=(1-rx)*(1-ry),q=rx*ry
            r=(rgba&255)*nw+(east&255)*ne+(south&255)*sw+(se&255)*q
            g=(rgba>>8&255)*nw+(east>>8&255)*ne+(south>>8&255)*sw+(se>>8&255)*q
            b=(rgba>>16&255)*nw+(east>>16&255)*ne+(south>>16&255)*sw+(se>>16&255)*q
          }
          u32[index]=0xff000000|Math.min(255,r*f*red+add)|(Math.min(255,g*f*green+add)<<8)|(Math.min(255,b*f*blue+add)<<16)
          z[index]=zt
        }
      }
    }
  }
  const cameraPosition=new T.Vector3()
  return {cpu:true,shadowMap:{},capabilities:{getMaxAnisotropy:()=>1},setClearColor(){},
    setPixelRatio(r){ratio=r},
    setSize(w,h){
      const scale=Math.min(ratio,Math.sqrt(1680000/(w*h)))
      width=canvas.width=Math.max(1,Math.round(w*scale));height=canvas.height=Math.max(1,Math.round(h*scale))
      color=ctx.createImageData(width,height);u32=new Uint32Array(color.data.buffer)
      z=new Float32Array(width*height)
    },
    render(scene,camera){
      if(!color)return
      lamp=scene.userData.lampPosition
      u32.fill(0xff151410);z.fill(Infinity)
      cameraPosition.copy(camera.position)
      scene.updateMatrixWorld();pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
      const transparent=[]
      scene.traverseVisible(o=>{if(o.isMesh){if(o.material.transparent)transparent.push(o);else paint(o)}})
      transparent.forEach(paint)
      ctx.putImageData(color,0,0)
    }}
}
