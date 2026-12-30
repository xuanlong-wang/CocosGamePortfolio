precision highp float;
attribute vec3 aPoint;
attribute vec3 aNormal;
uniform vec2 uSize;
uniform vec4 uPose;
uniform mat3 uModel;
varying vec3 local,world,norm,localN;
void main(){
  local=aPoint;
  localN=aNormal;
  norm=uModel*aNormal;
  world=uModel*aPoint;
  float w=1.0-world.z*.085;
  vec2 pixel=(uPose.xy/uSize*2.0-1.0)*vec2(1.,-1.);
  gl_Position=vec4(pixel*w+world.xy*(2.0*uPose.z/uSize),(uPose.w-world.z*.035)*w,w);
}
