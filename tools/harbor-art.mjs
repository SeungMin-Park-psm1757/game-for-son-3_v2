// Original pixel illustrations. Run with Node 22 from the project root.
// No source images, fonts, downloads or runtime dependencies.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { FISH_TYPES } from '../src/models/FishData.js';
const dest = 'assets/harbor';
mkdirSync(dest,{recursive:true});
const ink=0x101d34, brass=0xfac276, light=0xffedb7, foam=0xacf1df;
let w,h,pixels,seed=7341;
function start(width,height){ w=width; h=height; pixels=new Array(w*h).fill(null); }
const rnd=n=>Math.floor(((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296)*n);
const mix=(a,b,t)=>[16,8,0].reduce((c,s)=>c|(Math.round(((a>>s)&255)*(1-t)+((b>>s)&255)*t)<<s),0);
function dot(x,y,c,a=1){
    x=Math.round(x); y=Math.round(y);
    if(x<0||x>=w||y<0||y>=h)return;
    pixels[y*w+x]=a===1?c:mix(pixels[y*w+x],c,a);
}
function box(x,y,u,v,c,a=1){for(let j=0;j<v;j++)for(let i=0;i<u;i++)dot(x+i,y+j,c,a);}
function oval(x,y,u,v,c,a=1){
    for(let j=-v;j<=v;j++){
        const m=Math.round(u*Math.sqrt(1-(j/v)**2));
        box(x-m,y+j,2*m+1,1,c,a);
    }
}
function line(x,y,X,Y,c,n=1){
    const steps=Math.max(1,Math.abs(X-x),Math.abs(Y-y));
    for(let i=0;i<=steps;i++)box(x+(X-x)*i/steps,y+(Y-y)*i/steps,n,n,c);
}
function poly(c,...pts){
    const ys=pts.filter((_,i)=>i%2);
    for(let y=Math.min(...ys);y<=Math.max(...ys);y++){
        const hits=[];
        for(let i=0;i<pts.length;i+=2){
            const j=(i+2)%pts.length;
            if((pts[i+1]>y)!==(pts[j+1]>y))
                hits.push(Math.round(pts[i]+(pts[j]-pts[i])*(y-pts[i+1])/(pts[j+1]-pts[i+1])));
        }
        hits.sort((a,b)=>a-b);
        for(let i=0;i<hits.length;i+=2)box(hits[i],y,hits[i+1]-hits[i]+1,1,c);
    }
}
function star(x,y,c){box(x-1,y,3,1,c);box(x,y-2,1,5,c);dot(x,y,0xffffff);}
function outline(){
    const copy=pixels.slice();
    copy.forEach((c,i)=>{
        if(c!==null)return;
        if([i-w,i+w,i-1,i+1].some(j=>copy[j]!=null))pixels[i]=ink;
    });
}
function save(name,k=1){
    const int=n=>{const b=Buffer.alloc(4);b.writeUInt32BE(n);return b;};
    const chunk=(id,b)=>{const msg=Buffer.concat([Buffer.from(id),b]);return Buffer.concat([int(b.length),msg,int(crc32(msg))]);};
    const head=Buffer.concat([int(w*k),int(h*k),Buffer.from([8,6,0,0,0])]);
    const raw=Buffer.alloc((4*w*k+1)*h*k);
    for(let y=0;y<h*k;y++)for(let x=0;x<w*k;x++){
        const c=pixels[Math.floor(y/k)*w+Math.floor(x/k)];
        if(c!==null)raw.writeUInt32BE(c*256+255,y*(4*w*k+1)+1+x*4);
    }
    writeFileSync(dest+'/'+name+'.png',Buffer.concat([Buffer.from('89504e470d0a1a0a','hex'),chunk('IHDR',head),chunk('IDAT',deflateSync(raw)),chunk('IEND',Buffer.alloc(0))]));
}
function pine(x,y,n,c){
    for(let i=0;i<3;i++)poly(c,x,y-n+i*n/5|0,x-n/5,y-n/3+i*n/5|0,x+n/5,y-n/3+i*n/5|0);
    box(x-1,y-n/2|0,2,n/2,c);
}
function frond(x,y,s,c){
    line(x,y,x+s*4,y-18,c,2);
    for(const dir of [-1,1])for(let i=0;i<3;i++){
        const X=x+s*4,Y=y-18;
        poly(c,X,Y,X+dir*(4+i*2),Y-6+i*3,X+dir*(10+i),Y-3+i*4,X+dir*5,Y-3+i*3);
    }
}
function tower(x,y,size,c){
    box(x-size,y-size*3,2*size,size*3,c);
    poly(0x733e46,x-size-2,y-3*size,x,y-5*size,x+size+2,y-3*size+1);
    box(x-1,y-size*2,2,3,light);
    line(x,y-5*size,x,y-5*size-6,ink);
    box(x+1,y-5*size-6,6,3,0xe76943);
}
const regions=[
    ['freshwater',0x547ca4,0xffdc91,0x42968c,0x102f3a,0x285649],
    ['coast',0x855b86,0xffb46e,0x40939f,0x183653,0x3e4255],
    ['sea',0x254679,0xffd7ad,0x317cab,0x101d40,0x323961],
    ['treasure_island',0x171837,0xb77786,0x247982,0x111830,0x222442],
    ['aquarium',0x284c85,0x72bcd0,0x327e94,0x111a38,0x1b4050]
];
for(const [id,sky,dawn,surface,deep,rock] of regions){
    start(180,320);
    const night=id==='treasure_island',river=id==='freshwater',coast=id==='coast',tank=id==='aquarium';
    const horizon=tank?0:river?72:coast?64:48, sun=night?42:137;
    for(let y=0;y<h;y++)box(0,y,w,1,y<horizon?mix(sky,dawn,y/horizon):mix(surface,deep,Math.sqrt((y-horizon)/(h-horizon))));
    if(!tank){
        for(let i=0;i<56;i++)dot(rnd(w),rnd(horizon),light,.65);
        for(let r=38;r>=14;r-=4)oval(sun,horizon-23,r,r,light,.075);
        oval(sun,horizon-23,12,12,night?0xfff7d4:light);
        for(let i=0;i<22;i++)box(rnd(w),rnd(horizon-7),4+rnd(28),1+rnd(2),light,.28);
        for(let layer=0;layer<3;layer++){
            for(let x=0;x<w;x++){
                const n=Math.round((1+Math.sin(x*.08+layer)*.4)*(Math.abs(x-90)/90)*(22-layer*6))+rnd(3);
                box(x,horizon-n,1,n,mix(rock,dawn,.48-.19*layer));
            }
        }
        if(river){
            for(let i=0;i<50;i++)pine(rnd(180),horizon,rnd(22)+6,rock);
            for(let x=17;x<69;x+=17){box(x,horizon-9,14,9,0xa26747);box(x+4,horizon-7,4,5,light);poly(ink,x-2,horizon-9,x+7,horizon-16,x+15,horizon-9);}
        }else if(coast){
            tower(21,57,6,0xf8cea0);box(15,44,12,4,0xc65142);
            for(let x=48;x<112;x+=23){poly(light,x,63,x,49,x+8,63);box(x-2,63,13,2,rock);}
        }else if(night){
            for(let x=116;x<179;x++)box(x,39-Math.round(Math.sin((x-116)*.05)*10),1,20,rock);
            tower(145,35,5,0x433655);tower(134,39,3,0x5c4358);tower(156,37,4,0x392e48);
            frond(119,48,1,ink);frond(172,46,-1,ink);frond(9,49,1,ink);
            for(let x=132;x<164;x+=5)box(x,39,2,2,brass);
        }else{
            for(let x=19;x<80;x+=15){line(x,12,x+4,10,ink);line(x+4,10,x+9,13,ink);}
            poly(ink,123,42,164,42,157,48,130,48);
            box(140,16,2,27,ink);poly(light,139,17,139,40,124,40);poly(0xdb785d,143,22,159,40,143,40);
        }
    }
    for(let i=0;i<320;i++){
        const y=horizon+rnd(320-horizon),x=rnd(w);
        box(x,y,2+rnd(14),1,i%4?foam:ink,.03+.2*(1-y/320)**3);
    }
    for(let i=0;i<55&&!tank;i++)box(sun-16+rnd(30),horizon+rnd(46),2+rnd(9),1,light,.28);
    for(let y=horizon;y<300;y++){
        const n=Math.round((y-horizon)*.39);
        for(const [offset,width] of [[0,3],[6,12],[27,4],[64,24],[95,2]])
            box(sun-32+offset-n,y,width+Math.floor(n*.06),1,foam,.11*(1-y/300));
    }
    for(let side=0;side<2;side++){
        for(let i=0;i<16;i++){
            const x=side?179-rnd(15):rnd(15), y=160+rnd(162);
            oval(x,y,3+rnd(12),6+rnd(15),mix(rock,deep,.6));
            for(let k=0;k<5;k++){
                const X=x+rnd(16)-8,Y=y-rnd(20);
                line(x,y,X,Y,0x194556,2);
                oval(X,Y,2,4,river?0x588958:night?0xbc5a65:0x308583);
            }
        }
    }
    for(let i=0;i<60;i++)oval(rnd(w),314+rnd(12),2+rnd(12),3+rnd(6),mix(ink,rock,rnd(8)/10));
    if(river||coast)for(let i=0;i<24;i++){
        const x=rnd(w),y=88+rnd(110);
        if(x>28&&x<155)continue;
        oval(x,y,8,3,0x215963);oval(x,y-2,7,3,river?0x799f51:0xb88e6c);
        if(i%3===0)oval(x,y-4,3,2,0xffbc9c);
    }
    if(night){
        for(let i=0;i<3;i++){
            const x=30+i*59,y=236+i%2*40;
            box(x,y,10,78,0x233352);box(x,y,3,75,0x304766);box(x-3,y,16,4,0x385075);
        }
        box(126,289,25,15,ink);box(128,290,21,13,0x914c42);box(128,294,22,2,brass);
        for(const x of [129,138,146])box(x,290,2,13,brass);
        for(let i=0;i<42;i++)box(111+rnd(48),303+rnd(5),2,1,brass);
        for(let i=0;i<9;i++)star(120+rnd(37),267+rnd(34),light);
    }
    for(let i=0;i<68;i++)dot(rnd(w),horizon+rnd(320-horizon),foam,.58);
    save('bg_'+id,4);
}

// Species palette, body half-height and markings. The head faces left.
const shapes={
    pirami:[0x7aa698,7,'rose'],loach:[0xb48656,5,'barbel'],smelt:[0x85beda,5,'silver'],
    boonguh:[0xc9974f,12,'scale'],catfish:[0x635674,9,'barbel'],ssogari:[0xb47842,11,'spot'],
    carp:[0xf68b45,11,'scale'],gamulchi:[0x628468,7,'spot'],moon_carp:[0x789fd7,12,'moon'],
    anchovy:[0x5986bb,4,'silver'],mangdoong:[0xb89777,8,'spot'],gizzard_shad:[0x74aca5,9,'silver'],
    urock:[0x685a76,12,'band'],flounder:[0xb38768,12,'flat'],black_porgy:[0x587991,13,'band'],
    gwangeo:[0x78835d,10,'flat'],sea_bass:[0x418d91,8,'silver'],chamdom:[0xe76c63,13,'scale'],
    saury:[0x36688b,4,'bill'],godeungeo:[0x369692,8,'band'],spanish_mackerel:[0x6e91ac,7,'spot'],
    pollack:[0x94996b,7,'silver'],salmon:[0x629391,9,'rose'],galchi:[0x96bbe0,4,'ribbon'],
    cod:[0xa58b69,9,'barbel'],monkfish:[0x9b5964,12,'lamp'],bangeo:[0x4c9eac,9,'gold'],
    tuna:[0x376591,10,'gold'],sunfish:[0x81a3bf,15,'disc'],striped_jewfish:[0x8499a0,12,'band'],
    cheongsaechi:[0x3467a0,7,'bill'],whale_shark:[0x38658b,9,'whale'],storm_tuna:[0x3365bd,11,'bolt'],
    flying_fish:[0x4aa9c9,7,'wing'],lionfish:[0xc24e3a,11,'spine'],parrotfish:[0x27b9a5,11,'rose'],
    moray_eel:[0x9b9748,6,'ribbon'],barracuda:[0x739797,6,'band'],mahi_mahi:[0x75ba69,9,'gold'],
    giant_trevally:[0x7b92a6,11,'silver'],sailfish:[0x456bb3,8,'sail'],hammerhead:[0x577794,8,'hammer'],
    golden_fish:[0xffad31,12,'scale'],coelacanth:[0x5470a2,10,'spot'],oarfish:[0xa9b6ce,5,'ribbon']
};
function eye(x,y){
    oval(x,y,3,3,light);oval(x-1,y,2,2,ink);dot(x-1,y-1,0xffffff);
}
for(const fish of FISH_TYPES){
    const key=fish.id.slice(5);
    start(64,42);
    if(key==='manta_ray'){
        poly(0x355480,3,21,15,14,37,2,31,17,60,22,31,25,37,40,15,29);
        poly(0x77bace,4,22,22,19,30,22,23,26,31,36,14,27);
        line(31,21,62,21,ink);eye(11,19);
    }else if(['squid','giant_squid','webfoot_octopus'].includes(key)){
        const oct=key==='webfoot_octopus',col=oct?0xdd7258:key==='squid'?0xe39589:0xb05172;
        for(let i=0;i<7;i++){
            const y=6+i*5;
            line(27,20,14,y,col,3);line(14,y,4+(i%3)*3,y+(i%2?3:-3),col,3);
            dot(12,y,light);
        }
        if(oct)oval(39,20,17,16,col);
        else {poly(col,22,14,43,11,51,5,60,20,51,35,43,29,22,26);oval(36,20,18,9,col);}
        oval(27,21,9,9,col);oval(39,14,8,2,light,.6);eye(24,20);
    }else{
        const [body,r,mark]=shapes[key],dark=mix(body,ink,.46),pale=mix(body,0xfffce2,.64);
        const nose=['bill','sail'].includes(mark)?15:3,center=(nose+49)>>1;
        const fin=mark==='gold'||key==='oarfish'?key==='oarfish'?0xef5146:brass:dark;
        if(mark==='ribbon'){
            for(let x=60;x>=3;x--){
                const y=21+Math.round(Math.sin((x-5)/7)*Math.min(x/5,6));
                const size=Math.max(1,Math.round(r*(1-x/70)));
                box(x,y-size-2,1,size*2+2,fin);box(x,y-size,1,2*size,body);dot(x,y+size,pale);
            }
            oval(10,22,8,6,body);eye(8,21);
            if(key==='oarfish')for(let x=5;x<=14;x+=4)line(12,17,x,5,fin,2);
            if(key==='moray_eel')for(let x=15;x<51;x+=5)box(x,19+Math.sin((x-5)/7)*Math.min(x/5,6),2,2,dark);
        }else{
            const tail=mark==='disc'?43:60;
            poly(fin,40,21,tail,8,tail-4,21,tail,34);
            poly(dark,32,17,49,18,51,23,32,26);
            if(mark==='disc')poly(dark,21,20,36,1,35,20,36,40);
            if(mark==='sail'||mark==='spine')for(let x=20;x<=46;x+=4)poly(fin,x,20,x+1,2+(x%7),x+8,20);
            else poly(fin,center-8,19,center+3,Math.max(2,14-r),center+13,19);
            if(mark==='bill'||mark==='sail')line(2,20,22,20,pale,2);
            oval(center,21,center-nose,r,body);
            for(let x=nose;x<=2*center-nose;x++){
                const dy=Math.round(r*Math.sqrt(1-((x-center)/(center-nose))**2));
                if(dy>1){
                    box(x,21-dy,1,Math.ceil(dy*.34),dark);
                    box(x,21+Math.floor(dy*.52),1,Math.ceil(dy*.49),pale);
                    if(x>nose+12&&dy>4){
                        if(['band','spine'].includes(mark)&&x%7<3)box(x,22-dy,1,dy,mark==='spine'?light:dark);
                        if(['silver','gold','rose'].includes(mark))box(x,20,1,2,mark==='rose'?0xf98b7e:mark==='gold'?brass:foam);
                        if(['spot','flat','whale','scale','moon'].includes(mark)&&x%4===0)
                            for(let j=0;j<dy*1.3-1;j+=4)box(x,23-dy+j+(x%8?1:0),2,1,mark==='spot'?dark:pale);
                    }
                }
            }
            poly(mark==='wing'?foam:fin,nose+14,22,nose+23,21,mark==='wing'?46:nose+24,mark==='wing'?38:27);
            line(nose+2,23,nose+6,24,ink);
            if(mark==='flat'){
                eye(nose+14,17);
                for(let j=12;j<=42;j+=3){
                    const offset=Math.round(Math.sin((j-8)/12)*r);
                    box(j,20-offset,1,3,brass);
                    box(j,20+offset,1,3,brass);
                }
            }
            if(mark==='hammer'){box(4,9,7,25,body);eye(7,11);eye(7,31);}
            else eye(nose+7,19);
            if(mark==='barbel')for(let y=26;y<33;y+=4)line(6,24,2,y,ink);
            if(mark==='lamp'){line(20,12,12,4,dark,2);line(12,4,5,7,dark,2);oval(5,8,3,3,brass);}
            if(mark==='moon'){oval(27,18,6,6,light);oval(30,16,5,5,body);star(42,10,light);}
            if(mark==='bolt')poly(light,30,11,23,21,28,21,25,30,36,18,30,18,35,11);
            if(key==='golden_fish'){star(32,10,light);star(44,22,light);}
        }
    }
    outline();save(fish.id,6);
}

// Fisher and family. Shared eyes and warm highlights keep portraits and sprites related.
const coats=[0x286681,0x288370,0xc45641,0x6a5295,0x294273];
function person(name,level){
    start(48,48);
    const player=level>0,girl=name==='seyeon',mom=name==='mom',dad=name==='dad',shop=name==='shopkeeper';
    const hair=shop?0xc6b5a0:girl?0x6b372e:mom?0x542e34:0x342333,skin=0xffcc93,shade=0xd8825d;
    const coat=player?coats[(level-1)>>2]:girl?0xd76572:mom?0x347974:shop?0x9b5431:0x285681;
    const accent=player?[0xc96c37,0xe49151,0xffc058,0xffdf8a][(level-1)%4]:brass;
    if(!player){oval(23,38,15,11,coat);box(9,38,29,9,coat);box(20,30,7,7,skin);}
    else{
        for(const x of [14,24]){box(x,34,7,7,0x3b425a);box(x-1,40,9,4,0x593747);box(x,40,7,1,accent);}
        box(14,25,16,12,coat);box(14,34,16,2,accent);
        box(10,26,5,8,coat);box(10,33,5,4,skin);box(29,26,6,6,coat);
        line(31,35,44,8,ink,2);line(32,34,45,8,accent);box(31,28,5,4,skin);
        if(level>12)star(44,8,light);
    }
    const y=player?16:21,r=player?10:14;
    if(mom||girl){oval(23,y+3,17,17,hair);if(girl)for(const x of [6,40])oval(x,25,5,9,hair);}
    oval(22,y-2,r+2,r+2,hair);
    oval(22,y+2,r,r,shade);oval(22,y+1,r,r,skin);
    box(22-r,y-6,r*2,2,shade);
    for(let x=22-r;x<22+r;x+=5)poly(hair,x,y-8,x+6,y-8,x,y-3-(x%3));
    for(const side of [-1,1]){
        const x=22+side*(player?4:6);
        box(x-1,y,3,player?4:5,ink);dot(x,y,0xffffff);box(x+side*2-1,y+5,3,1,0xf08b71);
        if(dad||shop){box(x-4,y-2,9,1,ink);box(x-4,y+5,9,1,ink);box(x-4,y-2,1,7,ink);box(x+4,y-2,1,7,ink);box(20,y,5,1,ink);}
    }
    if(!player){
        for(const x of [14,26])box(x,y-3,5,1,hair);
        box(21,y+5,2,1,shade);
        box(19,y+7,7,2,0x963c3c);box(20,y+9,5,2,0xed7e69);box(20,y+7,5,1,light);
        line(12,36,16,45,ink);line(32,36,28,45,ink);
    }else box(21,y+6,3,1,0xa44743);
    if(shop){oval(19,28,4,2,hair);oval(25,28,4,2,hair);}
    if(player||name==='jeongwoo'||shop){
        const top=player?4:3;
        oval(22,top+4,player?11:15,4,coat);box(player?10:7,top+4,player?24:30,4,coat);
        box(player?11:7,top+6,player?25:31,2,accent);box(19,top+8,player?18:21,2,ink);
        star(22,top+4,light);
        if(player)for(let i=0;i<(level-1)%4;i++)box(12+i*3,top+2,2,2,light);
    }
    if(girl){oval(9,10,5,4,0xec6470);oval(16,11,4,4,0xe44e57);box(11,9,3,4,light);}
    if(mom)star(36,17,brass);
    const Y=player?27:36;
    poly(accent,14,Y,30,Y,22,Y+5);box(21,Y+4,2,player?3:7,ink);
    if(!player){
        poly(0xffe6ad,12,35,21,40,17,43);
        poly(0xffe6ad,32,35,23,40,27,43);
        box(22,42,2,2,light);
    }
    if(!player){box(11,41,2,6,accent);box(32,41,2,6,accent);}
    outline();save('char_'+name,player?4:8);
}
for(let lv=1;lv<=20;lv++)person('lv'+lv,lv);
for(const name of ['dad','mom','seyeon','jeongwoo','shopkeeper'])person(name,0);

for(const name of ['dock','pier','boat','sandbar']){
    start(64,30);
    if(name==='sandbar'){
        oval(32,16,30,10,0x995844);oval(32,14,29,9,0xe3a764);oval(32,13,27,8,light);
        for(let i=0;i<30;i++)box(12+rnd(40),9+rnd(9),2,1,0xd8915a);
    }else{
        const boat=name==='boat', wood=name==='pier'?0x814544:0xa75c39;
        poly(wood,2,10,61,10,boat?51:60,24,boat?13:4,24);
        for(let i=0;i<3;i++){box(4+i,8+i*3,56-2*i,2,brass);box(4+i,10+i*3,56-2*i,1,0x663042);}
        line(8,19,55,19,ink);
        for(const x of [9,21,43,54]){
            if(boat){oval(x,18,2,2,ink);dot(x,18,light);}
            else{box(x-2,6,5,21,0x532d35);box(x-1,6,2,17,wood);oval(x,6,3,1,brass);box(x-2,10,5,2,light);}
        }
    }
    outline();save('platform_'+name,4);
}
for(const name of ['coral_garden','shell_bed','bubble_fountain','treasure_castle','kelp_arch','moon_rocks']){
    start(64,48);
    oval(31,40,29,5,0x233653);
    for(let i=0;i<20;i++)oval(7+rnd(48),38+rnd(6),3,2,i%2?0x468087:0x3a506d);
    if(name==='treasure_castle'){
        box(11,28,42,11,0xa3654a);tower(31,37,6,0xc07e56);
        for(const x of [14,48])tower(x,40,4,0x936050);
        oval(31,37,4,6,ink);
    }else if(name==='kelp_arch'){
        for(let i=0;i<=32;i++){
            const x=32+Math.cos(i/10)*21,y=38-Math.sin(i/10)*28;
            oval(x,y,5,5,0x256658);oval(x-2,y-2,2,3,0x6fb77d);
        }
    }else if(name==='coral_garden'){
        for(let i=0;i<12;i++){
            const x=8+rnd(45),y=9+rnd(24),c=i%2?0xfa9368:0xc74858;
            line(x,39,x,y,c,3);line(x,y+9,x+6,y+2,c,2);line(x,y+6,x-5,y+1,c,2);box(x,y,3,2,light);
        }
    }else if(name==='moon_rocks'){
        for(const x of [14,31,46]){oval(x,34,10,7,0x526394);oval(x-2,31,6,3,0x8396c1);}
        oval(31,15,11,11,light);
        for(let y=0;y<25;y++)for(let x=26;x<46;x++)if((x-36)**2+(y-11)**2<=100)pixels[y*w+x]=null;
        star(44,15,light);
    }else if(name==='shell_bed'){
        for(let i=0;i<9;i++)line(31,38,10+5*i,13+(i-4)**2,0xe19a92,5);
        oval(32,30,8,8,0xffedce);star(29,27,0xffffff);
    }else{
        oval(31,34,14,7,0x4899a9);
        for(let i=0;i<7;i++){const x=20+rnd(22),y=6+rnd(23);oval(x,y,4,4,foam);oval(x,y,3,3,0x488bbe);box(x-2,y-2,2,1,light);}
    }
    outline();save('decor_'+name,3);
}
for(const name of ['shoe','trash','treasure','treasure_map','pirates_sword','pearl','crown','lure']){
    start(36,36);
    if(name==='shoe'){
        box(15,5,14,24,0x925245);oval(14,25,10,5,0xb1754c);box(5,28,25,3,ink);box(14,6,16,4,brass);
    }else if(name==='trash'){
        box(9,8,18,22,0x7090a5);box(9,13,18,11,0xb74744);oval(18,7,9,3,foam);oval(16,7,4,1,ink);star(18,18,light);
    }else if(name==='treasure'){
        oval(18,15,14,9,0xd67641);box(4,14,29,15,0x984735);box(4,15,29,3,brass);
        for(const x of [6,27])box(x,10,3,19,brass);box(15,15,7,7,light);box(17,17,3,4,ink);
    }else if(name==='treasure_map'){
        box(5,5,25,26,light);box(4,4,27,4,brass);box(4,27,27,4,brass);oval(14,16,6,5,0x8ab37b);
        line(19,16,25,22,0xb64334,2);line(19,22,25,16,0xb64334,2);
    }else if(name==='pirates_sword'){
        line(5,28,26,7,0xabcbda,4);line(6,18,17,29,brass,3);line(4,29,10,23,0x865443,3);star(28,6,light);
    }else if(name==='pearl'){
        oval(18,18,13,13,0xa19ed8);oval(16,16,11,11,0xffe4db);star(12,11,0xffffff);
    }else if(name==='crown'){
        poly(brass,3,9,11,16,18,5,25,16,32,9,29,27,6,27);
        box(6,24,24,3,light);oval(18,19,3,4,0xbd3841);
    }else{
        box(17,2,3,32,ink);oval(18,17,9,12,light);oval(18,13,9,8,0xf65236);box(9,18,19,3,ink);star(15,10,light);
    }
    outline();save(name==='lure'?name:'item_'+name,5);
}
