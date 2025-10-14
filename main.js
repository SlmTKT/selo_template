import * as THREE from 'three';
import {OrbitControls} from 'three/examples/jsm/controls/OrbitControls.js';
import { GLTFLoader } from 'three/examples/jsm/Addons.js';

const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setSize(window.innerWidth, window.innerHeight);
document.body.appendChild(renderer.domElement);

// Sets the color of the background.
renderer.setClearColor(0x000000);

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(
    45,
    window.innerWidth / window.innerHeight,
    0.1,
    1000
);

// Sets orbit control to move the camera around.
const orbit = new OrbitControls(camera, renderer.domElement);

// Camera positioning.
camera.position.set(6, 8, 14);
// Has to be done everytime we update the camera position.
orbit.update();

// Creates a 12 by 12 grid helper.
const gridHelper = new THREE.GridHelper(200, 100);
scene.add(gridHelper);

// Creates an axes helper with an axis length of 4.
const axesHelper = new THREE.AxesHelper(4);
scene.add(axesHelper);


const loader = new GLTFLoader();

let porcheModel = null;
let direction = 0; // 0: forward, 1: right, 2: backward, 3: left
let velocity = 0;
let momentum = 0;
const maxSpeed = 0.6;
const maxReverseSpeed = 0.3;
const acceleration = 0.03;
const brakeDeceleration = 0.05;
const friction = 0.012;
const driftFactor = 0.04;
const inertiaFactor = 0.92;
let baseRotateSpeed = Math.PI / 90;
const keysPressed = {
  ArrowUp: false,
  ArrowDown: false,
  ArrowLeft: false,
  ArrowRight: false
};

loader.load('porche.glb', function (gltf) {
  porcheModel = gltf.scene;
  scene.add(porcheModel);
}, undefined, function (error) {
  console.error(error);
});

    const color = 0xFFFFFF;
    const intensity = 10;
    const light = new THREE.DirectionalLight(color, intensity);
    light.position.set(10, 10, 10);
    light.target.position.set(0, 0, 0);
    scene.add(light);
    scene.add(light.target);




function animate() {
  if (porcheModel) {
    // Acceleration and braking curves
    if (keysPressed.ArrowUp) {
      // Non-linear acceleration curve
      velocity += acceleration * (1 - Math.abs(velocity) / maxSpeed);
    }
    if (keysPressed.ArrowDown) {
      // Braking is stronger than acceleration
      if (velocity > 0) {
        velocity -= brakeDeceleration;
      } else {
        velocity -= acceleration * (1 - Math.abs(velocity) / maxReverseSpeed);
      }
    }
    // Clamp velocity for forward and reverse
    if (velocity > maxSpeed) velocity = maxSpeed;
    if (velocity < -maxReverseSpeed) velocity = -maxReverseSpeed;

    // Inertia and friction
    if (!keysPressed.ArrowUp && !keysPressed.ArrowDown) {
      velocity *= inertiaFactor;
      if (Math.abs(velocity) < 0.001) velocity = 0;
    }

    // Steering based on speed
    let effectiveRotateSpeed = baseRotateSpeed * Math.abs(velocity / maxSpeed);
    if (effectiveRotateSpeed < baseRotateSpeed / 4) effectiveRotateSpeed = baseRotateSpeed / 4;

    // Only allow rotation if car is moving
    if (Math.abs(velocity) > 0.001) {
      if (keysPressed.ArrowLeft) {
        porcheModel.rotation.y += effectiveRotateSpeed;
        // Drift/sliding effect
        if (Math.abs(velocity) > 0.1) {
          porcheModel.position.x += Math.sin(porcheModel.rotation.y + Math.PI/2) * driftFactor * Math.abs(velocity);
        }
      }
      if (keysPressed.ArrowRight) {
        porcheModel.rotation.y -= effectiveRotateSpeed;
        // Drift/sliding effect
        if (Math.abs(velocity) > 0.1) {
          porcheModel.position.x += Math.sin(porcheModel.rotation.y - Math.PI/2) * driftFactor * Math.abs(velocity);
        }
      }
    }

    // Move Porsche (forward/backward)
    porcheModel.translateZ(velocity);

    // Camera follow (third-person)
  const camOffset = new THREE.Vector3(0, 10, -22); // negative Z for front view
  camOffset.applyAxisAngle(new THREE.Vector3(0,1,0), porcheModel.rotation.y);
  camera.position.copy(porcheModel.position.clone().add(camOffset));
  camera.lookAt(porcheModel.position);

    // Light follow
    light.position.copy(porcheModel.position.clone().add(new THREE.Vector3(10, 10, 10)));
    light.target.position.copy(porcheModel.position);
  }
  renderer.render(scene, camera);
}

renderer.setAnimationLoop(animate);

window.addEventListener('keydown', function (event) {
  if (event.key in keysPressed) {
    keysPressed[event.key] = true;
  }
});

window.addEventListener('keyup', function (event) {
  if (event.key in keysPressed) {
    keysPressed[event.key] = false;
  }
});

window.addEventListener('resize', function() {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
});