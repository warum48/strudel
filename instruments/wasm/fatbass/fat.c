// Fat Bass: mono bass voice + step transport. Build: zig cc wasm32-wasi (see build.sh)
#include <math.h>
#define EXP(n) __attribute__((export_name(n)))
#define TAU 6.2831853f
static float SR=48000, outL[128], outR[128];
static struct { int on,len,midi,voice,shape; float rate,cut,vowel; int slide; } N[32];
static float P[11]={140,.6f,.55f,.7f,.8f,.6f,7,1,.6f,.3f,.5f}; // bpm detune drive ott sub width res drums tone wtpos morph
static float clampfw(float v){ return v<0?0:v>1?1:v; }
// four one-pole lowpasses at the 4x rate, run before decimation
static float dec(float*z,float x){ for(int i=0;i<4;i++){ z[i]+=.5f*(x-z[i]); x=z[i]; } return x; }
static float draw[32];
// wavetable: 8 frames, each pre-rendered with 512,256..2 harmonics (mip levels) so high notes do not alias
static float WT[8][9][2048];
static void buildTables(void){
  static float sn[2048]; for(int i=0;i<2048;i++) sn[i]=sinf(TAU*i/2048);
  for(int f=0;f<8;f++){ float peak=0;
    for(int m=8;m>=0;m--){ int from=m==8?1:(512>>(m+1))+1;
      if(m<8) for(int i=0;i<2048;i++) WT[f][m][i]=WT[f][m+1][i];
      else for(int i=0;i<2048;i++) WT[f][m][i]=0;
      for(int h=from;h<=(512>>m);h++){
        float saw=1.f/h, a;
        if(f==0) a=h==1; else if(f==1) a=saw*saw; else if(f==2) a=saw; else if(f==3) a=(h&1)?saw:0;
        else { float c=f==4?3:f==5?7:f==6?13:23, d=(h-c)/(1+c*.25f); a=saw*.5f+expf(-d*d)*.6f; }
        for(int i=0;i<2048;i++) WT[f][m][i]+=a*sn[(h*i)&2047];
      }
    }
    for(int i=0;i<2048;i++) peak=fmaxf(peak,fabsf(WT[f][0][i]));
    for(int m=0;m<9;m++) for(int i=0;i<2048;i++) WT[f][m][i]/=peak;
  }
}
static float table(float pos,int mip,float p){
  float x=clampfw(pos)*7; int f=(int)x; if(f>6)f=6; float k=x-f, y=p*2048; int i=(int)y&2047; float t=y-(int)y; int j=(i+1)&2047;
  float a=WT[f][mip][i]+(WT[f][mip][j]-WT[f][mip][i])*t, b=WT[f+1][mip][i]+(WT[f+1][mip][j]-WT[f+1][mip][i])*t;
  return a+(b-a)*k;
}
static double pos; static int last=-1, cur=-1;
static float ph[7], sph, mph, amp, freq=40, fsm=500, dk, dkp, ds, gate_;
typedef struct { float a,b; } Svf;
static Svf pre[2], tone[2], split[2]; static float os[2][4];
static Svf fl[2][2], fv[2][3], x1[2], x2[2];
static float env[3], prevIn[2], dc[2], dcx[2];
static unsigned rs=1;
static float noise(void){ rs^=rs<<13; rs^=rs>>17; rs^=rs<<5; return (rs&0xffff)/32768.f-1; }
static float clampf(float v,float a,float b){ return v<a?a:v>b?b:v; }
// TPT state-variable filter; mode 0 low, 1 band
static float svf(Svf*s,float x,float f,float q,int mode){
  float g=tanf(3.14159265f*clampf(f,20,SR*.45f)/SR), k=1/q, a1=1/(1+g*(g+k));
  float v3=x-s->b, v1=a1*s->a+g*a1*v3, v2=s->b+g*v1; s->a=2*v1-s->a; s->b=2*v2-s->b;
  return mode?v1*k:v2;
}
static float blep(float t,float dt){ if(t<dt){t/=dt;return t+t-t*t-1;} if(t>1-dt){t=(t-1)/dt;return t*t+t+t+1;} return 0; }
static float wrap(float v){ return v-floorf(v); }
static float lfo(int shape,float p){
  switch(shape){ case 0: return 1-fabsf(2*p-1); case 1: return .5f-.5f*cosf(TAU*p); case 2: return p; case 3: return 1-p; case 4: return p<.5f;
    default:{ float x=p*32; int i=(int)x; float t=x-i; return draw[i&31]*(1-t)+draw[(i+1)&31]*t; } }
}
static const float VOW[5][3]={{800,1150,2900},{400,1700,2600},{300,2200,3000},{450,800,2830},{325,700,2530}};

EXP("init") void init(float sr){ SR=sr; buildTables(); for(int i=0;i<7;i++) ph[i]=noise()*.5f+.5f; }
EXP("outL") float* getL(void){ return outL; }
EXP("outR") float* getR(void){ return outR; }
EXP("param") void param(int i,float v){ P[i]=v; }
EXP("drawPoint") void drawPoint(int i,float v){ draw[i&31]=v; }
EXP("clear") void clear(void){ for(int i=0;i<32;i++) N[i].on=0; }
EXP("note") void note(int s,int len,int midi,int voice,int shape,float rate,float cut,int vowel,int slide){
  N[s].on=1; N[s].len=len; N[s].midi=midi; N[s].voice=voice; N[s].shape=shape; N[s].rate=rate; N[s].cut=cut; N[s].vowel=vowel; N[s].slide=slide;
}
EXP("position") float position(void){ return (float)pos; }
EXP("rewind") void rewind_(void){ pos=0; last=cur=-1; amp=0; }

EXP("process") void process(void){
  float det=P[1], drv=P[2], ott=P[3], sub=P[4], wid=P[5], res=P[6];
  double inc=P[0]/60.0*4/SR; // 16th steps per sample
  for(int n=0;n<128;n++){
    int step=(int)pos; float frac=(float)(pos-step);
    if(step!=last){ last=step;
      if(cur>=0 && (step<cur || step>=cur+N[cur].len)) cur=-1;
      if(N[step].on) cur=step;
      if(P[7]>0){ if(step%8==0){dk=1;dkp=0;} if(step%8==4) ds=1; }
    }
    int held=cur>=0 && N[cur].on;
    float since=held? (float)(pos-cur):0, left=held? N[cur].len-since:0;
    int nx=held?(cur+N[cur].len)&31:0;
    gate_ = held && (left>.08f || (N[nx].on && N[nx].slide));
    amp+=(gate_-amp)*(gate_?.008f:.004f);
    static int voice=0, shape=1, vow=0; static float rate=8, cut=520;
    if(held){ voice=N[cur].voice; shape=N[cur].shape; rate=N[cur].rate; cut=N[cur].cut; vow=(int)N[cur].vowel;
      float f=440*powf(2,(N[cur].midi-69)/12.f); freq+=(f-freq)*(N[cur].slide?.0006f:.02f); }
    float l=lfo(shape, wrap((float)(pos/16.0)*rate));
    // ---- mid layer: 7 detuned oscillators one octave up, spread in stereo
    float base=freq*2/SR, L=0,R=0;
    mph=wrap(mph+base);
    int mip=0; while(mip<8 && (512>>mip)*base*1.02f>.45f) mip++;
    float wtp=P[9]+(l-.5f)*P[10];
    float fmi = voice==1 ? (.15f+.55f*l) : 0;
    for(int i=0;i<7;i++){
      float o=(i-3)/3.f, dt=base*powf(2,o*det*(voice==2?.6f:.3f)/12.f);
      ph[i]=wrap(ph[i]+dt);
      float p=wrap(ph[i]+fmi*sinf(TAU*mph));
      float s = voice==4 ? table(wtp,mip,p) : voice==3 ? (p<.5f?1.f:-1.f)+blep(p,dt)-blep(wrap(p+.5f),dt) : 2*p-1-blep(p,dt);
      float pan=.5f+o*.5f*wid, w=i==3?1.f:.75f;
      L+=s*w*(1-pan); R+=s*w*pan;
    }
    float m[2]={L*.45f,R*.45f};
    fsm+=(cut*powf(2,(l-.35f)*3.6f)-fsm)*.02f;
    for(int c=0;c<2;c++){
      float x=m[c];
      if(voice==1){ float y=0; for(int k=0;k<3;k++) y+=svf(&fv[c][k],x,VOW[vow][k]*(.7f+.6f*l),7,1)*(k?0.9f:1.6f); x=y*2; }
      else { x=svf(&fl[c][0],x,fsm,.7f+res*.5f,0); x=svf(&fl[c][1],x,fsm*1.02f,.8f,0); }
      // ---- distortion, 4x oversampled: tanh into sine fold
      x=svf(&pre[c],x,6000,.6f,0); float air=x-svf(&split[c],x,2500,.6f,0); x-=air; float g=1+drv*11, y4=0;
      for(int k=1;k<=4;k++){ float u=prevIn[c]+(x-prevIn[c])*k*.25f; float t=tanhf(u*g+.15f*drv); y4=dec(os[c],sinf(t*(1.2f+drv*.9f))); }
      prevIn[c]=x; x=svf(&tone[c],y4,1200*powf(12,P[8]),.6f,0)+air*.4f*P[8];
      float y=x-dcx[c]+.995f*dc[c]; dcx[c]=x; dc[c]=y;
      m[c]=y-svf(&x1[c],y,110,.7f,0); // keep the mids out of the sub range
    }
    // ---- sub: clean sine with a touch of saturation, mono
    sph=wrap(sph+freq/SR);
    float s=tanhf(sinf(TAU*sph)*1.4f)*sub*.75f;
    float mix[2]={(m[0]*.6f+s)*amp,(m[1]*.6f+s)*amp};
    // ---- OTT-style 3 band up+down compression (linked stereo)
    float lo[2],md[2],hi[2];
    for(int c=0;c<2;c++){ lo[c]=svf(&x2[c],mix[c],150,.6f,0); static Svf h[2]; float low2=svf(&h[c],mix[c],2500,.6f,0); hi[c]=mix[c]-low2; md[c]=low2-lo[c]; }
    float*b[3]={lo,md,hi}; float o2[2]={0,0};
    static const float thr[3]={.35f,.22f,.12f};
    for(int k=0;k<3;k++){
      float pk=fmaxf(fabsf(b[k][0]),fabsf(b[k][1]));
      env[k]+=(pk-env[k])*(pk>env[k]?.01f:.0008f);
      float gc=env[k]>.003f? powf(thr[k]/env[k],ott*.75f):1;
      gc=clampf(gc,.15f,k==2?1.8f:3.5f);
      o2[0]+=b[k][0]*gc; o2[1]+=b[k][1]*gc;
    }
    // ---- drums, ducking the bass under the kick
    float kick=0, sn=0;
    if(dk>.001f){ dkp=wrap(dkp+(45+150*dk*dk*dk*dk)/SR); kick=sinf(TAU*dkp)*dk; dk*=.99982f; }
    if(ds>.001f){ sn=(noise()*.6f+sinf(ds*ds*900))*ds*.5f; ds*=.9996f; }
    float duck=1-.7f*dk*dk;
    outL[n]=tanhf((o2[0]*duck*.85f+kick*.9f+sn)*1.1f)*.85f;
    outR[n]=tanhf((o2[1]*duck*.85f+kick*.9f+sn)*1.1f)*.85f;
    pos+=inc; if(pos>=32) pos-=32;
  }
}
