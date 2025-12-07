import * as THREE from 'three';

class Letter3DObject {
    constructor(container, initialShape = 'sphere', initialText = 'A') {
        this.container = container;
        this.currentShape = initialShape;
        this.currentText = initialText;
        this.rotationSpeed = 1.0;
        this.sizeMultiplier = 1.0;
        this.shapeSize = 1.0;
        this.letterSize = 1.0;
        this.depthVariance = 1.0;
        this.spacing = 2;
        this.deformationFrequency = 0.0;
        this.deformationAmplitude = 0.2;
        this.deformationSpeed = 1.0;
        this.stableOverlapping = true;
        this.hideBackFaces = true;
        this.squareColor = '#4a90e2';
        this.letterColor = '#ffffff';
        this.bgColor = '#000000';
        // Mettre à jour la couleur de fond initiale
        if (this.scene) {
            this.scene.background = new THREE.Color('#000000');
        }
        this.loadedImage = null;
        this.exportDuration = 5;
        this.exportResolution = '4k';
        this.isExporting = false;
        this.mediaRecorder = null;
        this.recordedChunks = [];
        this.exportRenderer = null;
        this.exportCanvas = null;
        this.technicalMode = false;
        this.extremeTechnicalMode = false;
        this.technicalColors = {
            wireframe: '#00ff00',
            axes: '#ffffff',
            box: '#ff0000',
            grid: '#444444',
            points: '#ffff00',
            normals: '#00ffff',
            centroid: '#ff00ff'
        };
        
        this.scene = null;
        this.camera = null;
        this.renderer = null;
        this.sprites = [];
        this.mesh = null;
        this.wireframeHelper = null;
        this.axesHelper = null;
        this.boxHelper = null;
        this.gridHelper = null;
        this.pointMarkers = null;
        this.normalsHelper = null;
        this.centroidHelper = null;
        this.vertexNormalsHelper = null;
        
        this.init();
        this.setupControls();
        this.animate();
    }
    
    init() {
        // Scène
        this.scene = new THREE.Scene();
        this.scene.background = new THREE.Color('#000000');
        
        // Caméra
        const aspect = this.container.clientWidth / this.container.clientHeight;
        this.camera = new THREE.PerspectiveCamera(75, aspect, 0.1, 1000);
        this.camera.position.z = 5;
        
        // Renderer
        this.renderer = new THREE.WebGLRenderer({ antialias: true });
        this.renderer.setSize(this.container.clientWidth, this.container.clientHeight);
        this.container.appendChild(this.renderer.domElement);
        
        // Lumière
        const light = new THREE.AmbientLight(0xffffff, 1);
        this.scene.add(light);
        
        // Créer la forme initiale
        this.createShape(this.currentShape);
        
        // Gérer le redimensionnement
        window.addEventListener('resize', () => this.onWindowResize());
    }
    
    updateBackgroundColor() {
        const color = new THREE.Color(this.bgColor);
        this.scene.background = color;
    }
    
    createShape(shapeType) {
        // Supprimer l'ancienne forme et les sprites
        if (this.mesh) {
            this.scene.remove(this.mesh);
        }
        this.sprites.forEach(sprite => this.scene.remove(sprite));
        this.sprites = [];
        
        let geometry;
        const baseSize = 2 * this.shapeSize;
        
        switch(shapeType) {
            case 'sphere':
                // Augmenter la résolution pour une meilleure couverture
                geometry = new THREE.SphereGeometry(baseSize, 64, 64);
                break;
            case 'box':
                geometry = new THREE.BoxGeometry(baseSize * 1.5, baseSize * 1.5, baseSize * 1.5, 20, 20, 20);
                break;
            case 'torus':
                geometry = new THREE.TorusGeometry(baseSize, baseSize * 0.4, 32, 100);
                break;
            case 'cylinder':
                geometry = new THREE.CylinderGeometry(baseSize, baseSize, baseSize * 2, 32, 32);
                break;
            case 'cone':
                geometry = new THREE.ConeGeometry(baseSize, baseSize * 2, 32, 32);
                break;
            case 'torusKnot1':
                // Nœud torique (3,2) - Trèfle
                geometry = new THREE.TorusKnotGeometry(baseSize * 0.5, baseSize * 0.15, 128, 32, 3, 2);
                break;
            case 'torusKnot2':
                // Nœud torique (5,3) - Complexe
                geometry = new THREE.TorusKnotGeometry(baseSize * 0.5, baseSize * 0.15, 128, 32, 5, 3);
                break;
            case 'torusKnot3':
                // Nœud torique (7,2) - Étoile
                geometry = new THREE.TorusKnotGeometry(baseSize * 0.5, baseSize * 0.15, 128, 32, 7, 2);
                break;
            case 'torusKnot4':
                // Nœud torique (8,3) - Spiralé
                geometry = new THREE.TorusKnotGeometry(baseSize * 0.5, baseSize * 0.15, 128, 32, 8, 3);
                break;
            case 'torusKnot5':
                // Nœud torique (9,4) - Ultra complexe
                geometry = new THREE.TorusKnotGeometry(baseSize * 0.5, baseSize * 0.15, 128, 32, 9, 4);
                break;
            case 'figure8':
                // Nœud Figure-8 (géométrie paramétrique)
                geometry = this.createFigure8Knot(baseSize);
                break;
            case 'lemniscate':
                // Lemniscate (symbole infini)
                geometry = this.createLemniscate(baseSize);
                break;
            case 'helixDouble':
                // Double hélice
                geometry = this.createDoubleHelix(baseSize);
                break;
            case 'spiral3D':
                // Spirale 3D complexe
                geometry = this.createSpiral3D(baseSize);
                break;
            case 'mobius':
                // Ruban de Möbius
                geometry = this.createMobiusStrip(baseSize);
                break;
            default:
                geometry = new THREE.SphereGeometry(baseSize, 64, 64);
        }
        
        // Créer un matériau transparent pour voir les sprites (optionnel)
        const material = new THREE.MeshBasicMaterial({
            color: 0xffffff,
            transparent: true,
            opacity: 0.05,
            wireframe: false,
            visible: false // Cacher la forme de base pour ne voir que les lettres
        });
        
        this.mesh = new THREE.Mesh(geometry, material);
        this.scene.add(this.mesh);
        
        // Créer les helpers techniques si le mode est activé
        this.updateTechnicalHelpers();
        
        // Créer les sprites avec lettres sur chaque face
        this.createLetterSprites(geometry);
    }
    
    updateTechnicalHelpers() {
        // Supprimer les anciens helpers
        if (this.wireframeHelper) {
            this.scene.remove(this.wireframeHelper);
            this.wireframeHelper = null;
        }
        if (this.axesHelper) {
            this.scene.remove(this.axesHelper);
            this.axesHelper = null;
        }
        if (this.boxHelper) {
            this.scene.remove(this.boxHelper);
            this.boxHelper = null;
        }
        if (this.gridHelper) {
            this.scene.remove(this.gridHelper);
            this.gridHelper = null;
        }
        if (this.pointMarkers) {
            this.scene.remove(this.pointMarkers);
            this.pointMarkers = null;
        }
        if (this.normalsHelper) {
            this.scene.remove(this.normalsHelper);
            this.normalsHelper = null;
        }
        if (this.centroidHelper) {
            this.scene.remove(this.centroidHelper);
            this.centroidHelper = null;
        }
        if (this.vertexNormalsHelper) {
            this.scene.remove(this.vertexNormalsHelper);
            this.vertexNormalsHelper = null;
        }
        
        if (this.technicalMode && this.mesh) {
            const wireframeColor = new THREE.Color(this.technicalColors.wireframe);
            const axesColor = new THREE.Color(this.technicalColors.axes);
            const boxColor = new THREE.Color(this.technicalColors.box);
            const gridColor = new THREE.Color(this.technicalColors.grid);
            const pointsColor = new THREE.Color(this.technicalColors.points);
            const normalsColor = new THREE.Color(this.technicalColors.normals);
            const centroidColor = new THREE.Color(this.technicalColors.centroid);
            
            // Wireframe helper (contours)
            const edges = new THREE.EdgesGeometry(this.mesh.geometry);
            const wireframeMaterial = new THREE.LineBasicMaterial({
                color: wireframeColor,
                linewidth: 1,
                transparent: true,
                opacity: 0.4
            });
            this.wireframeHelper = new THREE.LineSegments(edges, wireframeMaterial);
            this.wireframeHelper.position.copy(this.mesh.position);
            this.wireframeHelper.rotation.copy(this.mesh.rotation);
            this.scene.add(this.wireframeHelper);
            
            // Axes helper (axes X, Y, Z) - personnalisé pour les couleurs
            const axesSize = 5;
            const axesGroup = new THREE.Group();
            
            // X axis
            const xGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(axesSize, 0, 0)
            ]);
            const xMaterial = new THREE.LineBasicMaterial({ color: axesColor });
            const xAxis = new THREE.Line(xGeometry, xMaterial);
            axesGroup.add(xAxis);
            
            // Y axis
            const yGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, axesSize, 0)
            ]);
            const yMaterial = new THREE.LineBasicMaterial({ color: axesColor });
            const yAxis = new THREE.Line(yGeometry, yMaterial);
            axesGroup.add(yAxis);
            
            // Z axis
            const zGeometry = new THREE.BufferGeometry().setFromPoints([
                new THREE.Vector3(0, 0, 0),
                new THREE.Vector3(0, 0, axesSize)
            ]);
            const zMaterial = new THREE.LineBasicMaterial({ color: axesColor });
            const zAxis = new THREE.Line(zGeometry, zMaterial);
            axesGroup.add(zAxis);
            
            this.axesHelper = axesGroup;
            this.scene.add(this.axesHelper);
            
            // Box helper (hitbox/bounding box)
            this.boxHelper = new THREE.BoxHelper(this.mesh, boxColor.getHex());
            this.scene.add(this.boxHelper);
            
            // Grid helper (grille de référence)
            const gridColor2 = new THREE.Color(gridColor).multiplyScalar(0.5);
            this.gridHelper = new THREE.GridHelper(10, 10, gridColor.getHex(), gridColor2.getHex());
            this.scene.add(this.gridHelper);
            
            // Marqueurs de points (points clés de la géométrie)
            const pointsGeometry = new THREE.BufferGeometry();
            const positions = this.mesh.geometry.attributes.position;
            const pointPositions = [];
            
            // Prendre un échantillon de points (tous les 10 points pour éviter la surcharge)
            const step = this.extremeTechnicalMode ? 5 : 10;
            for (let i = 0; i < positions.count; i += step) {
                pointPositions.push(positions.getX(i), positions.getY(i), positions.getZ(i));
            }
            
            pointsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(pointPositions, 3));
            const pointsMaterial = new THREE.PointsMaterial({
                color: pointsColor,
                size: this.extremeTechnicalMode ? 0.15 : 0.1,
                transparent: true,
                opacity: 0.6
            });
            this.pointMarkers = new THREE.Points(pointsGeometry, pointsMaterial);
            this.pointMarkers.position.copy(this.mesh.position);
            this.pointMarkers.rotation.copy(this.mesh.rotation);
            this.scene.add(this.pointMarkers);
            
            // Mode extrême : visualisations supplémentaires
            if (this.extremeTechnicalMode) {
                // Normales des faces
                const normalsGeometry = new THREE.BufferGeometry();
                const normalsPositions = [];
                const positionsAttr = this.mesh.geometry.attributes.position;
                const normalsAttr = this.mesh.geometry.attributes.normal;
                
                for (let i = 0; i < positionsAttr.count; i += 3) {
                    const x = (positionsAttr.getX(i) + positionsAttr.getX(i+1) + positionsAttr.getX(i+2)) / 3;
                    const y = (positionsAttr.getY(i) + positionsAttr.getY(i+1) + positionsAttr.getY(i+2)) / 3;
                    const z = (positionsAttr.getZ(i) + positionsAttr.getZ(i+1) + positionsAttr.getZ(i+2)) / 3;
                    
                    const nx = (normalsAttr.getX(i) + normalsAttr.getX(i+1) + normalsAttr.getX(i+2)) / 3;
                    const ny = (normalsAttr.getY(i) + normalsAttr.getY(i+1) + normalsAttr.getY(i+2)) / 3;
                    const nz = (normalsAttr.getZ(i) + normalsAttr.getZ(i+1) + normalsAttr.getZ(i+2)) / 3;
                    
                    const length = 0.3;
                    normalsPositions.push(x, y, z, x + nx * length, y + ny * length, z + nz * length);
                }
                
                normalsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(normalsPositions, 3));
                const normalsMaterial = new THREE.LineBasicMaterial({
                    color: normalsColor,
                    transparent: true,
                    opacity: 0.5
                });
                this.normalsHelper = new THREE.LineSegments(normalsGeometry, normalsMaterial);
                this.normalsHelper.position.copy(this.mesh.position);
                this.normalsHelper.rotation.copy(this.mesh.rotation);
                this.scene.add(this.normalsHelper);
                
                // Centroïde (centre de masse)
                const centroid = new THREE.Vector3();
                this.mesh.geometry.computeBoundingBox();
                this.mesh.geometry.boundingBox.getCenter(centroid);
                
                const centroidGeometry = new THREE.SphereGeometry(0.15, 16, 16);
                const centroidMaterial = new THREE.MeshBasicMaterial({
                    color: centroidColor,
                    transparent: true,
                    opacity: 0.8
                });
                this.centroidHelper = new THREE.Mesh(centroidGeometry, centroidMaterial);
                this.centroidHelper.position.copy(centroid);
                this.scene.add(this.centroidHelper);
                
                // Normales des vertices (plus dense)
                const vertexNormalsGeometry = new THREE.BufferGeometry();
                const vertexNormalsPositions = [];
                const vertexStep = 5;
                
                for (let i = 0; i < positionsAttr.count; i += vertexStep) {
                    const x = positionsAttr.getX(i);
                    const y = positionsAttr.getY(i);
                    const z = positionsAttr.getZ(i);
                    
                    const nx = normalsAttr.getX(i);
                    const ny = normalsAttr.getY(i);
                    const nz = normalsAttr.getZ(i);
                    
                    const length = 0.2;
                    vertexNormalsPositions.push(x, y, z, x + nx * length, y + ny * length, z + nz * length);
                }
                
                vertexNormalsGeometry.setAttribute('position', new THREE.Float32BufferAttribute(vertexNormalsPositions, 3));
                const vertexNormalsMaterial = new THREE.LineBasicMaterial({
                    color: normalsColor,
                    transparent: true,
                    opacity: 0.3
                });
                this.vertexNormalsHelper = new THREE.LineSegments(vertexNormalsGeometry, vertexNormalsMaterial);
                this.vertexNormalsHelper.position.copy(this.mesh.position);
                this.vertexNormalsHelper.rotation.copy(this.mesh.rotation);
                this.scene.add(this.vertexNormalsHelper);
            }
        }
    }
    
    createFigure8Knot(size) {
        // Nœud Figure-8 (géométrie paramétrique)
        const points = [];
        const segments = 200;
        const radius = size * 0.3;
        
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * Math.PI * 2;
            const x = Math.sin(t) * (3 + Math.cos(2 * t)) * radius;
            const y = Math.sin(2 * t) * radius;
            const z = Math.cos(t) * (3 + Math.cos(2 * t)) * radius;
            points.push(new THREE.Vector3(x, y, z));
        }
        
        const curve = new THREE.CatmullRomCurve3(points);
        const geometry = new THREE.TubeGeometry(curve, segments, size * 0.1, 16, false);
        return geometry;
    }
    
    createLemniscate(size) {
        // Lemniscate (symbole infini)
        const points = [];
        const segments = 200;
        const radius = size * 0.4;
        
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * Math.PI * 2;
            const scale = Math.sqrt(2 * Math.cos(2 * t));
            const x = scale * Math.cos(t) * radius;
            const y = scale * Math.sin(t) * radius;
            const z = Math.sin(t * 2) * radius * 0.3;
            points.push(new THREE.Vector3(x, y, z));
        }
        
        const curve = new THREE.CatmullRomCurve3(points);
        const geometry = new THREE.TubeGeometry(curve, segments, size * 0.1, 16, false);
        return geometry;
    }
    
    createDoubleHelix(size) {
        // Double hélice (comme l'ADN)
        const points = [];
        const segments = 300;
        const radius = size * 0.3;
        const height = size * 1.5;
        
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * Math.PI * 4;
            const y = (i / segments - 0.5) * height;
            
            // Première hélice
            const x1 = Math.cos(t) * radius;
            const z1 = Math.sin(t) * radius;
            points.push(new THREE.Vector3(x1, y, z1));
            
            // Deuxième hélice (décalée)
            const x2 = Math.cos(t + Math.PI) * radius;
            const z2 = Math.sin(t + Math.PI) * radius;
            points.push(new THREE.Vector3(x2, y, z2));
        }
        
        const curve = new THREE.CatmullRomCurve3(points);
        const geometry = new THREE.TubeGeometry(curve, segments * 2, size * 0.08, 16, false);
        return geometry;
    }
    
    createSpiral3D(size) {
        // Spirale 3D complexe
        const points = [];
        const segments = 250;
        const radius = size * 0.4;
        
        for (let i = 0; i <= segments; i++) {
            const t = (i / segments) * Math.PI * 6;
            const r = (i / segments) * radius;
            const x = Math.cos(t) * r;
            const y = Math.sin(t * 2) * radius * 0.5;
            const z = Math.sin(t) * r;
            points.push(new THREE.Vector3(x, y, z));
        }
        
        const curve = new THREE.CatmullRomCurve3(points);
        const geometry = new THREE.TubeGeometry(curve, segments, size * 0.1, 16, false);
        return geometry;
    }
    
    createMobiusStrip(size) {
        // Ruban de Möbius (surface à une seule face)
        const points = [];
        const segments = 200;
        const radius = size * 0.5;
        
        for (let i = 0; i <= segments; i++) {
            const u = (i / segments) * Math.PI * 2;
            const v = -1 + (i % 2) * 2; // Alterner entre -1 et 1
            
            const x = (radius + v * size * 0.15 * Math.cos(u / 2)) * Math.cos(u);
            const y = (radius + v * size * 0.15 * Math.cos(u / 2)) * Math.sin(u);
            const z = v * size * 0.15 * Math.sin(u / 2);
            points.push(new THREE.Vector3(x, y, z));
        }
        
        const curve = new THREE.CatmullRomCurve3(points);
        const geometry = new THREE.TubeGeometry(curve, segments, size * 0.12, 16, false);
        return geometry;
    }
    
    createLetterSprites(geometry) {
        const positions = geometry.attributes.position;
        const normals = geometry.attributes.normal;
        
        // Créer un sprite pour chaque triangle (face) avec un espacement configurable
        let spriteIndex = 0;
        // Utiliser l'espacement configuré par l'utilisateur
        const step = this.spacing;
        
        for (let i = 0; i < positions.count; i += 3 * step) {
            // Utiliser le centre du triangle
            const i1 = i;
            const i2 = i + 1;
            const i3 = i + 2;
            
            const x = (positions.getX(i1) + positions.getX(i2) + positions.getX(i3)) / 3;
            const y = (positions.getY(i1) + positions.getY(i2) + positions.getY(i3)) / 3;
            const z = (positions.getZ(i1) + positions.getZ(i2) + positions.getZ(i3)) / 3;
            
            // Normal moyenne pour orienter le sprite
            const nx = (normals.getX(i1) + normals.getX(i2) + normals.getX(i3)) / 3;
            const ny = (normals.getY(i1) + normals.getY(i2) + normals.getY(i3)) / 3;
            const nz = (normals.getZ(i1) + normals.getZ(i2) + normals.getZ(i3)) / 3;
            
            this.createSprite(x, y, z, nx, ny, nz, spriteIndex);
            spriteIndex++;
        }
    }
    
    createSprite(x, y, z, nx, ny, nz, spriteIndex) {
        // Calculer les dimensions du canvas
        const baseHeight = 256;
        let canvasWidth, canvasHeight;
        
        if (this.loadedImage) {
            // Si une image est chargée, utiliser ses dimensions
            const imgAspect = this.loadedImage.width / this.loadedImage.height;
            canvasHeight = baseHeight;
            canvasWidth = baseHeight * imgAspect;
        } else {
            // Sinon, calculer selon le texte
            const text = this.currentText.trim() || ' ';
            const letterSize = baseHeight * 0.6 * this.letterSize;
            
            // Mesurer la largeur du texte
            const tempCanvas = document.createElement('canvas');
            const tempContext = tempCanvas.getContext('2d');
            tempContext.font = `bold ${letterSize}px Helvetica, Arial, sans-serif`;
            const textWidth = tempContext.measureText(text).width;
            
            // Calculer la largeur du canvas (avec marges)
            const margin = baseHeight * 0.1;
            const minWidth = baseHeight; // Largeur minimale (carré)
            const textWidthWithMargin = textWidth + (margin * 2);
            canvasWidth = Math.max(minWidth, textWidthWithMargin);
            canvasHeight = baseHeight;
        }
        
        // Créer un canvas rectangulaire
        const canvas = document.createElement('canvas');
        canvas.width = canvasWidth;
        canvas.height = canvasHeight;
        const context = canvas.getContext('2d');
        
        // Dessiner le rectangle avec le texte
        this.drawTextOnCanvas(context, canvasWidth, canvasHeight, spriteIndex);
        
        // Créer la texture
        const texture = new THREE.CanvasTexture(canvas);
        texture.needsUpdate = true;
        
        // Stocker le canvas pour pouvoir le mettre à jour
        const spriteMaterial = new THREE.SpriteMaterial({
            map: texture,
            transparent: true,
            depthWrite: false,
            depthTest: true
        });
        
        const sprite = new THREE.Sprite(spriteMaterial);
        sprite.position.set(x, y, z);
        
        // Stocker la position originale pour calculer la distance
        sprite.userData.originalPosition = new THREE.Vector3(x, y, z);
        
        // Calculer un renderOrder fixe basé sur la position originale (avant rotation)
        // Cela garantit que l'ordre de rendu reste stable pendant la rotation
        // Utiliser la coordonnée Z originale pour déterminer l'ordre (plus proche = ordre plus élevé)
        // Multiplier par un grand nombre pour avoir des valeurs distinctes
        const baseZ = z;
        sprite.userData.fixedRenderOrder = Math.floor((baseZ + 10) * 1000);
        sprite.userData.normal = new THREE.Vector3(nx, ny, nz);
        sprite.userData.canvas = canvas;
        sprite.userData.texture = texture;
        sprite.userData.material = spriteMaterial;
        sprite.userData.spriteIndex = spriteIndex;
        sprite.userData.aspectRatio = canvasWidth / canvasHeight; // Pour maintenir les proportions
        
        this.scene.add(sprite);
        this.sprites.push(sprite);
    }
    
    drawTextOnCanvas(context, width, height, spriteIndex) {
        // Fond transparent
        context.clearRect(0, 0, width, height);
        
        if (this.loadedImage) {
            // Si une image est chargée, dessiner l'image
            const margin = height * 0.05;
            const imgWidth = width - (margin * 2);
            const imgHeight = height - (margin * 2);
            
            // Dessiner le fond (optionnel, peut être transparent)
            context.fillStyle = this.squareColor;
            context.fillRect(margin, margin, imgWidth, imgHeight);
            
            // Dessiner l'image pour qu'elle remplisse le rectangle
            context.drawImage(this.loadedImage, margin, margin, imgWidth, imgHeight);
        } else {
            // Sinon, dessiner le texte comme avant
            // Dessiner le rectangle (avec un peu de marge)
            const margin = height * 0.1;
            const rectWidth = width - (margin * 2);
            const rectHeight = height - (margin * 2);
            context.fillStyle = this.squareColor;
            context.fillRect(margin, margin, rectWidth, rectHeight);
            
            // Obtenir le texte complet
            const text = this.currentText.trim() || ' ';
            
            // Dessiner le texte au centre
            const letterSize = height * 0.6 * this.letterSize;
            context.fillStyle = this.letterColor;
            context.font = `bold ${letterSize}px Helvetica, Arial, sans-serif`;
            context.textAlign = 'center';
            context.textBaseline = 'middle';
            context.fillText(text, width / 2, height / 2);
        }
    }
    
    updateAllSprites(forceRecreate = false) {
        // Si on force la recréation (changement de texte ou taille de lettre)
        if (forceRecreate && this.mesh) {
            const geometry = this.mesh.geometry;
            this.sprites.forEach(sprite => this.scene.remove(sprite));
            this.sprites = [];
            this.createLetterSprites(geometry);
        } else {
            // Sinon, juste redessiner les canvas existants (changement de couleur)
            this.sprites.forEach(sprite => {
                const canvas = sprite.userData.canvas;
                const context = canvas.getContext('2d');
                const spriteIndex = sprite.userData.spriteIndex;
                
                // Redessiner le canvas
                this.drawTextOnCanvas(context, canvas.width, canvas.height, spriteIndex);
                
                // Mettre à jour la texture
                sprite.userData.texture.needsUpdate = true;
            });
        }
    }
    
    updateSpriteSizes() {
        const cameraPosition = this.camera.position;
        
        // Trouver la distance min et max pour normaliser (seulement pour les sprites visibles)
        let minDistance = Infinity;
        let maxDistance = -Infinity;
        const spriteDistances = [];
        
        // D'abord, déterminer quels sprites sont visibles et calculer les distances
        this.sprites.forEach(sprite => {
            // Calculer la normale du sprite (vers l'extérieur)
            const spritePosition = sprite.position;
            const normal = spritePosition.clone().normalize();
            
            // Vecteur de la position du sprite vers la caméra
            const toCamera = cameraPosition.clone().sub(spritePosition).normalize();
            
            // Produit scalaire : si positif, le sprite est visible (face avant)
            const dotProduct = normal.dot(toCamera);
            const isVisible = dotProduct > 0;
            
            const distance = spritePosition.distanceTo(cameraPosition);
            spriteDistances.push({ sprite, distance, isVisible });
            
            if (isVisible) {
                minDistance = Math.min(minDistance, distance);
                maxDistance = Math.max(maxDistance, distance);
            }
        });
        
        const distanceRange = maxDistance - minDistance;
        
        // Séparer les sprites en face avant et face arrière
        const frontFaceSprites = [];
        const backFaceSprites = [];
        
        spriteDistances.forEach(({ sprite, distance, isVisible }) => {
            if (isVisible) {
                frontFaceSprites.push({ sprite, distance });
            } else {
                backFaceSprites.push({ sprite, distance });
            }
        });
        
        // Calculer d'abord les tailles de tous les sprites
        const spriteSizes = [];
        
        spriteDistances.forEach(({ sprite, distance, isVisible }) => {
            if (!isVisible && this.hideBackFaces) {
                sprite.visible = false;
                return;
            }
            
            sprite.visible = this.hideBackFaces ? isVisible : true;
            
            if (!sprite.visible) {
                return;
            }
            
            // Normaliser la distance entre 0 et 1
            const normalizedDistance = distanceRange > 0 
                ? (distance - minDistance) / distanceRange 
                : 0.5;
            
            // Plus proche = plus grand, plus loin = plus petit
            // Inverser pour que proche = 1, loin = 0
            const sizeFactor = 1 - normalizedDistance;
            
            // Taille de base avec variation selon la distance (réduite pour moins d'overlapping)
            const baseSize = 0.08 * this.sizeMultiplier;
            
            // Variance de profondeur : contrôle l'amplitude de la différence entre proche et loin
            // depthVariance = 0 : pas de variation (tous les carrés ont la même taille)
            // depthVariance = 1 : variation normale
            // depthVariance > 1 : variation accentuée (proche beaucoup plus grand, loin beaucoup plus petit)
            const varianceFactor = this.depthVariance;
            const minSizeRatio = 0.3 - (varianceFactor - 1) * 0.2; // Plus petit quand variance augmente
            const maxSizeRatio = 1.5 + (varianceFactor - 1) * 1.0; // Plus grand quand variance augmente
            
            const minSize = baseSize * Math.max(0.1, minSizeRatio); // Taille minimale (loin)
            const maxSize = baseSize * maxSizeRatio; // Taille maximale (proche)
            
            // Appliquer la variance : plus la variance est élevée, plus l'écart est grand
            const scale = minSize + (maxSize - minSize) * sizeFactor;
            
            // Maintenir le ratio d'aspect pour les rectangles
            const aspectRatio = sprite.userData.aspectRatio || 1;
            sprite.scale.set(scale * aspectRatio, scale, 1);
            
            // Stocker la taille pour le tri
            spriteSizes.push({ sprite, scale, isVisible });
        });
        
        // Séparer par face avant/arrière et trier par taille (les plus grands en premier)
        const frontFaceWithSizes = spriteSizes.filter(({ isVisible }) => isVisible);
        const backFaceWithSizes = spriteSizes.filter(({ isVisible }) => !isVisible);
        
        // Trier par taille décroissante (les plus grands d'abord)
        frontFaceWithSizes.sort((a, b) => b.scale - a.scale);
        backFaceWithSizes.sort((a, b) => b.scale - a.scale);
        
        // Trouver le renderOrder minimum pour la face avant
        const minFrontRenderOrderValue = 0;
        const backFaceOffsetValue = 1000000;
        const backFaceBaseOrderValue = minFrontRenderOrderValue - backFaceOffsetValue;
        
        // Assigner les renderOrder pour la face avant basés sur la taille (les plus grands ont un ordre plus élevé)
        frontFaceWithSizes.forEach(({ sprite, scale }, index) => {
            // Les plus grands sprites ont un renderOrder plus élevé
            sprite.renderOrder = Math.floor(scale * 1000000) + index;
        });
        
        // Assigner les renderOrder pour la face arrière (toujours en dessous, mais triés par taille aussi)
        backFaceWithSizes.forEach(({ sprite, scale }, index) => {
            sprite.renderOrder = backFaceBaseOrderValue + Math.floor(scale * 1000000) + index;
        });
    }
    
    animate() {
        requestAnimationFrame(() => this.animate());
        
        // Faire tourner la forme uniquement horizontalement (comme un ballon de foot)
        if (this.mesh) {
            this.mesh.rotation.y += 0.01 * this.rotationSpeed;
            // Pas de rotation verticale
            
            // Mettre à jour les helpers techniques pour suivre la rotation
            if (this.technicalMode) {
                if (this.wireframeHelper) {
                    this.wireframeHelper.rotation.copy(this.mesh.rotation);
                }
                if (this.boxHelper) {
                    this.boxHelper.update();
                }
                if (this.pointMarkers) {
                    this.pointMarkers.rotation.copy(this.mesh.rotation);
                }
                if (this.normalsHelper) {
                    this.normalsHelper.rotation.copy(this.mesh.rotation);
                }
                if (this.vertexNormalsHelper) {
                    this.vertexNormalsHelper.rotation.copy(this.mesh.rotation);
                }
            }
        }
        
        // Faire tourner les sprites avec la forme
        this.sprites.forEach(sprite => {
            // Appliquer la rotation de la forme aux sprites
            const originalPos = sprite.userData.originalPosition.clone();
            
            // Créer une matrice de rotation uniquement horizontale (Y)
            const rotationMatrix = new THREE.Matrix4();
            rotationMatrix.makeRotationY(this.mesh.rotation.y);
            
            // Appliquer la rotation
            originalPos.applyMatrix4(rotationMatrix);
            
            // Appliquer la déformation en onde si activée
            if (this.deformationFrequency > 0) {
                // Calculer une onde sinusoïdale basée sur la position originale
                const time = Date.now() * 0.001 * this.deformationSpeed; // Temps en secondes avec vitesse
                const freq = this.deformationFrequency;
                const amp = this.deformationAmplitude;
                
                // Utiliser la position originale (avant rotation) pour calculer l'onde
                const origPos = sprite.userData.originalPosition;
                
                // Déformation spécifique selon la forme
                let waveX, waveY, waveZ;
                
                switch(this.currentShape) {
                    case 'sphere':
                        // Onde radiale pour la sphère
                        waveX = Math.sin(origPos.x * freq + time) * amp;
                        waveY = Math.cos(origPos.y * freq + time * 0.7) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 1.3) * amp;
                        break;
                    case 'box':
                        // Onde directionnelle pour le cube
                        waveX = Math.sin(origPos.x * freq + time) * amp;
                        waveY = Math.sin(origPos.y * freq + time * 0.8) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 1.2) * amp;
                        break;
                    case 'torus':
                    case 'torusKnot':
                        // Onde circulaire pour les tores
                        waveX = Math.cos(origPos.x * freq + time) * amp;
                        waveY = Math.sin(origPos.y * freq + time * 1.1) * amp;
                        waveZ = Math.cos(origPos.z * freq + time * 0.9) * amp;
                        break;
                    case 'cylinder':
                        // Onde verticale pour le cylindre
                        waveX = Math.sin(origPos.x * freq + time) * amp * 0.5;
                        waveY = Math.sin(origPos.y * freq + time * 1.5) * amp;
                        waveZ = Math.sin(origPos.z * freq + time) * amp * 0.5;
                        break;
                    case 'cone':
                        // Onde conique
                        waveX = Math.sin(origPos.x * freq + time) * amp * (1 - Math.abs(origPos.y) * 0.3);
                        waveY = Math.sin(origPos.y * freq + time * 1.2) * amp;
                        waveZ = Math.sin(origPos.z * freq + time) * amp * (1 - Math.abs(origPos.y) * 0.3);
                        break;
                    case 'torusKnot1':
                    case 'torusKnot2':
                    case 'torusKnot3':
                    case 'torusKnot4':
                    case 'torusKnot5':
                        // Onde spiralée pour les nœuds toriques
                        const dist = origPos.length();
                        const angle = Math.atan2(origPos.z, origPos.x);
                        waveX = Math.sin(origPos.x * freq + time + angle) * amp * (1 + dist * 0.15);
                        waveY = Math.cos(origPos.y * freq + time * 1.1 + angle * 0.5) * amp * (1 + dist * 0.15);
                        waveZ = Math.sin(origPos.z * freq + time * 0.9 + angle) * amp * (1 + dist * 0.15);
                        break;
                    case 'figure8':
                        // Onde pour le nœud Figure-8
                        waveX = Math.sin(origPos.x * freq + time) * amp * 0.8;
                        waveY = Math.cos(origPos.y * freq + time * 1.3) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 0.7) * amp * 0.8;
                        break;
                    case 'lemniscate':
                        // Onde pour la lemniscate (infini)
                        const infAngle = Math.atan2(origPos.y, origPos.x);
                        waveX = Math.sin(origPos.x * freq + time + infAngle) * amp;
                        waveY = Math.cos(origPos.y * freq + time * 1.2 + infAngle) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 0.8) * amp * 0.6;
                        break;
                    case 'helixDouble':
                        // Onde pour la double hélice
                        waveX = Math.sin(origPos.x * freq + time) * amp * 0.7;
                        waveY = Math.sin(origPos.y * freq + time * 2) * amp * 1.2;
                        waveZ = Math.cos(origPos.z * freq + time) * amp * 0.7;
                        break;
                    case 'spiral3D':
                        // Onde pour la spirale 3D
                        const spiralDist = origPos.length();
                        waveX = Math.sin(origPos.x * freq + time) * amp * (1 + spiralDist * 0.1);
                        waveY = Math.cos(origPos.y * freq + time * 1.4) * amp * (1 + spiralDist * 0.1);
                        waveZ = Math.sin(origPos.z * freq + time * 0.6) * amp * (1 + spiralDist * 0.1);
                        break;
                    case 'mobius':
                        // Onde pour le ruban de Möbius
                        const mobiusAngle = Math.atan2(origPos.y, origPos.x);
                        waveX = Math.sin(origPos.x * freq + time + mobiusAngle * 0.5) * amp;
                        waveY = Math.cos(origPos.y * freq + time * 1.1 + mobiusAngle) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 0.9 + mobiusAngle * 0.3) * amp;
                        break;
                    default:
                        waveX = Math.sin(origPos.x * freq + time) * amp;
                        waveY = Math.cos(origPos.y * freq + time * 0.7) * amp;
                        waveZ = Math.sin(origPos.z * freq + time * 1.3) * amp;
                }
                
                // Créer un vecteur de déformation
                const deformation = new THREE.Vector3(waveX, waveY, waveZ);
                
                // Appliquer la rotation à la déformation aussi
                deformation.applyMatrix4(rotationMatrix);
                
                // Ajouter la déformation à la position
                originalPos.add(deformation);
            }
            
            sprite.position.copy(originalPos);
            
            // Les sprites sont toujours face à la caméra (2D sans perspective)
            // Three.js gère cela automatiquement avec les sprites
        });
        
        // Mettre à jour les tailles selon la distance
        this.updateSpriteSizes();
        
        this.renderer.render(this.scene, this.camera);
    }
    
    setupControls() {
        const shapeSelect = document.getElementById('shape-select');
        const shapeSizeSlider = document.getElementById('shape-size-slider');
        const shapeSizeValue = document.getElementById('shape-size-value');
        const deformationSlider = document.getElementById('deformation-slider');
        const deformationValue = document.getElementById('deformation-value');
        const deformationAmplitudeSlider = document.getElementById('deformation-amplitude-slider');
        const deformationAmplitudeValue = document.getElementById('deformation-amplitude-value');
        const deformationSpeedSlider = document.getElementById('deformation-speed-slider');
        const deformationSpeedValue = document.getElementById('deformation-speed-value');
        const imageInput = document.getElementById('image-input');
        const clearImageBtn = document.getElementById('clear-image-btn');
        const letterInput = document.getElementById('letter-input');
        const letterSizeSlider = document.getElementById('letter-size-slider');
        const letterSizeValue = document.getElementById('letter-size-value');
        const squareSizeSlider = document.getElementById('square-size-slider');
        const squareSizeValue = document.getElementById('square-size-value');
        const spacingSlider = document.getElementById('spacing-slider');
        const spacingValue = document.getElementById('spacing-value');
        const depthVarianceSlider = document.getElementById('depth-variance-slider');
        const depthVarianceValue = document.getElementById('depth-variance-value');
        const stableOverlappingToggle = document.getElementById('stable-overlapping-toggle');
        const hideBackFacesToggle = document.getElementById('hide-backfaces-toggle');
        const squareColorInput = document.getElementById('square-color');
        const letterColorInput = document.getElementById('letter-color');
        const bgColorInput = document.getElementById('bg-color');
        const speedSlider = document.getElementById('speed-slider');
        const speedValue = document.getElementById('speed-value');
        
        shapeSelect.addEventListener('change', (e) => {
            this.currentShape = e.target.value;
            this.createShape(this.currentShape);
        });
        
        shapeSizeSlider.addEventListener('input', (e) => {
            this.shapeSize = parseFloat(e.target.value);
            shapeSizeValue.textContent = this.shapeSize.toFixed(1);
            this.createShape(this.currentShape);
        });
        
        deformationSlider.addEventListener('input', (e) => {
            this.deformationFrequency = parseFloat(e.target.value);
            deformationValue.textContent = this.deformationFrequency.toFixed(1);
        });
        
        deformationAmplitudeSlider.addEventListener('input', (e) => {
            this.deformationAmplitude = parseFloat(e.target.value);
            deformationAmplitudeValue.textContent = this.deformationAmplitude.toFixed(2);
        });
        
        deformationSpeedSlider.addEventListener('input', (e) => {
            this.deformationSpeed = parseFloat(e.target.value);
            deformationSpeedValue.textContent = this.deformationSpeed.toFixed(1);
        });
        
        imageInput.addEventListener('change', (e) => {
            const file = e.target.files[0];
            if (file && file.type.startsWith('image/')) {
                const reader = new FileReader();
                reader.onload = (event) => {
                    const img = new Image();
                    img.onload = () => {
                        this.loadedImage = img;
                        clearImageBtn.style.display = 'block';
                        // Recréer tous les sprites avec l'image
                        if (this.mesh) {
                            this.createShape(this.currentShape);
                        }
                    };
                    img.src = event.target.result;
                };
                reader.readAsDataURL(file);
            }
        });
        
        clearImageBtn.addEventListener('click', () => {
            this.loadedImage = null;
            imageInput.value = '';
            clearImageBtn.style.display = 'none';
            // Recréer tous les sprites sans l'image
            if (this.mesh) {
                this.createShape(this.currentShape);
            }
        });
        
        letterInput.addEventListener('input', (e) => {
            const text = e.target.value || ' ';
            this.currentText = text;
            this.updateAllSprites(true); // Force la recréation car la taille peut changer
        });
        
        letterSizeSlider.addEventListener('input', (e) => {
            this.letterSize = parseFloat(e.target.value);
            letterSizeValue.textContent = this.letterSize.toFixed(1);
            this.updateAllSprites(true); // Force la recréation car la taille peut changer
        });
        
        squareSizeSlider.addEventListener('input', (e) => {
            this.sizeMultiplier = parseFloat(e.target.value);
            // Afficher avec 2 décimales si < 1, sinon 1 décimale
            squareSizeValue.textContent = this.sizeMultiplier < 1 
                ? this.sizeMultiplier.toFixed(2) 
                : this.sizeMultiplier.toFixed(1);
        });
        
        spacingSlider.addEventListener('input', (e) => {
            this.spacing = parseInt(e.target.value);
            spacingValue.textContent = this.spacing;
            // Recréer les sprites avec le nouvel espacement
            if (this.mesh) {
                this.createShape(this.currentShape);
            }
        });
        
        depthVarianceSlider.addEventListener('input', (e) => {
            this.depthVariance = parseFloat(e.target.value);
            depthVarianceValue.textContent = this.depthVariance.toFixed(1);
        });
        
        stableOverlappingToggle.addEventListener('change', (e) => {
            this.stableOverlapping = e.target.checked;
        });
        
        hideBackFacesToggle.addEventListener('change', (e) => {
            this.hideBackFaces = e.target.checked;
        });
        
        const technicalModeToggle = document.getElementById('technical-mode-toggle');
        const extremeTechnicalToggle = document.getElementById('extreme-technical-toggle');
        const technicalColorsSection = document.getElementById('technical-colors-section');
        const wireframeColorInput = document.getElementById('wireframe-color');
        const axesColorInput = document.getElementById('axes-color');
        const boxColorInput = document.getElementById('box-color');
        const gridColorInput = document.getElementById('grid-color');
        const pointsColorInput = document.getElementById('points-color');
        const normalsColorInput = document.getElementById('normals-color');
        const centroidColorInput = document.getElementById('centroid-color');
        const extremeColors = document.querySelectorAll('.extreme-color-control');
        
        technicalModeToggle.addEventListener('change', (e) => {
            this.technicalMode = e.target.checked;
            technicalColorsSection.style.display = this.technicalMode ? 'block' : 'none';
            if (!this.technicalMode) {
                this.extremeTechnicalMode = false;
                extremeTechnicalToggle.checked = false;
            }
            this.updateTechnicalHelpers();
        });
        
        extremeTechnicalToggle.addEventListener('change', (e) => {
            this.extremeTechnicalMode = e.target.checked && this.technicalMode;
            extremeColors.forEach(el => {
                el.style.display = this.extremeTechnicalMode ? 'block' : 'none';
            });
            this.updateTechnicalHelpers();
        });
        
        wireframeColorInput.addEventListener('input', (e) => {
            this.technicalColors.wireframe = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        axesColorInput.addEventListener('input', (e) => {
            this.technicalColors.axes = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        boxColorInput.addEventListener('input', (e) => {
            this.technicalColors.box = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        gridColorInput.addEventListener('input', (e) => {
            this.technicalColors.grid = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        pointsColorInput.addEventListener('input', (e) => {
            this.technicalColors.points = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        normalsColorInput.addEventListener('input', (e) => {
            this.technicalColors.normals = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        centroidColorInput.addEventListener('input', (e) => {
            this.technicalColors.centroid = e.target.value;
            this.updateTechnicalHelpers();
        });
        
        squareColorInput.addEventListener('input', (e) => {
            this.squareColor = e.target.value;
            this.updateAllSprites();
        });
        
        letterColorInput.addEventListener('input', (e) => {
            this.letterColor = e.target.value;
            this.updateAllSprites();
        });
        
        bgColorInput.addEventListener('input', (e) => {
            this.bgColor = e.target.value;
            this.updateBackgroundColor();
        });
        
        speedSlider.addEventListener('input', (e) => {
            this.rotationSpeed = parseFloat(e.target.value);
            speedValue.textContent = this.rotationSpeed.toFixed(1);
        });
        
        const exportDurationSlider = document.getElementById('export-duration-slider');
        const exportDurationValue = document.getElementById('export-duration-value');
        const exportResolutionSelect = document.getElementById('export-resolution-select');
        const exportBtn = document.getElementById('export-btn');
        const exportStatus = document.getElementById('export-status');
        
        exportDurationSlider.addEventListener('input', (e) => {
            this.exportDuration = parseInt(e.target.value);
            exportDurationValue.textContent = this.exportDuration;
        });
        
        exportResolutionSelect.addEventListener('change', (e) => {
            this.exportResolution = e.target.value;
        });
        
        exportBtn.addEventListener('click', () => {
            if (!this.isExporting) {
                this.startExport(exportStatus, exportBtn);
            }
        });
    }
    
    async startExport(statusElement, btnElement) {
        if (this.isExporting) return;
        
        this.isExporting = true;
        btnElement.disabled = true;
        btnElement.textContent = 'Export...';
        statusElement.style.display = 'block';
        
        try {
            // Définir la résolution selon le choix
            let exportWidth, exportHeight;
            switch(this.exportResolution) {
                case '1080p':
                    exportWidth = 1920;
                    exportHeight = 1080;
                    break;
                case '1440p':
                    exportWidth = 2560;
                    exportHeight = 1440;
                    break;
                case '4k':
                default:
                    exportWidth = 3840;
                    exportHeight = 2160;
                    break;
            }
            
            // Créer un canvas haute résolution pour l'export
            this.exportCanvas = document.createElement('canvas');
            this.exportCanvas.width = exportWidth;
            this.exportCanvas.height = exportHeight;
            
            // Créer un renderer haute résolution
            this.exportRenderer = new THREE.WebGLRenderer({ 
                canvas: this.exportCanvas,
                antialias: true,
                alpha: false,
                preserveDrawingBuffer: true
            });
            this.exportRenderer.setPixelRatio(1); // Pas besoin de pixelRatio car on contrôle la taille
            this.exportRenderer.setSize(exportWidth, exportHeight, false);
            this.exportRenderer.setClearColor(this.scene.background);
            
            // Copier la scène et la caméra pour l'export
            const exportCamera = this.camera.clone();
            exportCamera.aspect = exportWidth / exportHeight;
            exportCamera.updateProjectionMatrix();
            exportCamera.position.copy(this.camera.position);
            exportCamera.rotation.copy(this.camera.rotation);
            
            // Fonction de rendu pour l'export
            const renderExportFrame = () => {
                // Mettre à jour la rotation comme dans animate()
                if (this.mesh) {
                    this.mesh.rotation.y += 0.01 * this.rotationSpeed;
                }
                
                // Mettre à jour les sprites
                this.sprites.forEach(sprite => {
                    const originalPos = sprite.userData.originalPosition.clone();
                    const rotationMatrix = new THREE.Matrix4();
                    rotationMatrix.makeRotationY(this.mesh.rotation.y);
                    originalPos.applyMatrix4(rotationMatrix);
                    
                    if (this.deformationFrequency > 0) {
                        const time = Date.now() * 0.001 * this.deformationSpeed;
                        const freq = this.deformationFrequency;
                        const amp = this.deformationAmplitude;
                        const origPos = sprite.userData.originalPosition;
                        
                        let waveX, waveY, waveZ;
                        switch(this.currentShape) {
                            case 'sphere':
                                waveX = Math.sin(origPos.x * freq + time) * amp;
                                waveY = Math.cos(origPos.y * freq + time * 0.7) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 1.3) * amp;
                                break;
                            case 'box':
                                waveX = Math.sin(origPos.x * freq + time) * amp;
                                waveY = Math.sin(origPos.y * freq + time * 0.8) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 1.2) * amp;
                                break;
                            case 'torus':
                            case 'torusKnot':
                                waveX = Math.cos(origPos.x * freq + time) * amp;
                                waveY = Math.sin(origPos.y * freq + time * 1.1) * amp;
                                waveZ = Math.cos(origPos.z * freq + time * 0.9) * amp;
                                break;
                            case 'cylinder':
                                waveX = Math.sin(origPos.x * freq + time) * amp * 0.5;
                                waveY = Math.sin(origPos.y * freq + time * 1.5) * amp;
                                waveZ = Math.sin(origPos.z * freq + time) * amp * 0.5;
                                break;
                            case 'cone':
                                waveX = Math.sin(origPos.x * freq + time) * amp * (1 - Math.abs(origPos.y) * 0.3);
                                waveY = Math.sin(origPos.y * freq + time * 1.2) * amp;
                                waveZ = Math.sin(origPos.z * freq + time) * amp * (1 - Math.abs(origPos.y) * 0.3);
                                break;
                            case 'torusKnot1':
                            case 'torusKnot2':
                            case 'torusKnot3':
                            case 'torusKnot4':
                            case 'torusKnot5':
                                const dist = origPos.length();
                                const angle = Math.atan2(origPos.z, origPos.x);
                                waveX = Math.sin(origPos.x * freq + time + angle) * amp * (1 + dist * 0.15);
                                waveY = Math.cos(origPos.y * freq + time * 1.1 + angle * 0.5) * amp * (1 + dist * 0.15);
                                waveZ = Math.sin(origPos.z * freq + time * 0.9 + angle) * amp * (1 + dist * 0.15);
                                break;
                            case 'figure8':
                                waveX = Math.sin(origPos.x * freq + time) * amp * 0.8;
                                waveY = Math.cos(origPos.y * freq + time * 1.3) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 0.7) * amp * 0.8;
                                break;
                            case 'lemniscate':
                                const infAngle = Math.atan2(origPos.y, origPos.x);
                                waveX = Math.sin(origPos.x * freq + time + infAngle) * amp;
                                waveY = Math.cos(origPos.y * freq + time * 1.2 + infAngle) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 0.8) * amp * 0.6;
                                break;
                            case 'helixDouble':
                                waveX = Math.sin(origPos.x * freq + time) * amp * 0.7;
                                waveY = Math.sin(origPos.y * freq + time * 2) * amp * 1.2;
                                waveZ = Math.cos(origPos.z * freq + time) * amp * 0.7;
                                break;
                            case 'spiral3D':
                                const spiralDist = origPos.length();
                                waveX = Math.sin(origPos.x * freq + time) * amp * (1 + spiralDist * 0.1);
                                waveY = Math.cos(origPos.y * freq + time * 1.4) * amp * (1 + spiralDist * 0.1);
                                waveZ = Math.sin(origPos.z * freq + time * 0.6) * amp * (1 + spiralDist * 0.1);
                                break;
                            case 'mobius':
                                const mobiusAngle = Math.atan2(origPos.y, origPos.x);
                                waveX = Math.sin(origPos.x * freq + time + mobiusAngle * 0.5) * amp;
                                waveY = Math.cos(origPos.y * freq + time * 1.1 + mobiusAngle) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 0.9 + mobiusAngle * 0.3) * amp;
                                break;
                            default:
                                waveX = Math.sin(origPos.x * freq + time) * amp;
                                waveY = Math.cos(origPos.y * freq + time * 0.7) * amp;
                                waveZ = Math.sin(origPos.z * freq + time * 1.3) * amp;
                        }
                        
                        const deformation = new THREE.Vector3(waveX, waveY, waveZ);
                        deformation.applyMatrix4(rotationMatrix);
                        originalPos.add(deformation);
                    }
                    
                    sprite.position.copy(originalPos);
                });
                
                this.updateSpriteSizes();
                
                // Rendre sur le canvas haute résolution
                this.exportRenderer.render(this.scene, exportCamera);
            };
            
            // Capturer le canvas haute résolution
            const stream = this.exportCanvas.captureStream(60); // 60 FPS
            
            // Créer le MediaRecorder avec une qualité maximale
            const options = {
                mimeType: 'video/webm;codecs=vp9',
                videoBitsPerSecond: 50000000 // 50 Mbps pour une qualité maximale
            };
            
            // Fallback si vp9 n'est pas supporté
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                options.mimeType = 'video/webm;codecs=vp8';
                options.videoBitsPerSecond = 20000000; // 20 Mbps pour VP8
            }
            
            if (!MediaRecorder.isTypeSupported(options.mimeType)) {
                options.mimeType = 'video/webm';
            }
            
            this.mediaRecorder = new MediaRecorder(stream, options);
            this.recordedChunks = [];
            
            this.mediaRecorder.ondataavailable = (event) => {
                if (event.data.size > 0) {
                    this.recordedChunks.push(event.data);
                }
            };
            
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.recordedChunks, { type: 'video/webm' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `3d-export-${this.exportResolution}-${Date.now()}.webm`;
                document.body.appendChild(a);
                a.click();
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                
                // Nettoyer
                if (this.exportRenderer) {
                    this.exportRenderer.dispose();
                    this.exportRenderer = null;
                }
                if (this.exportCanvas) {
                    this.exportCanvas = null;
                }
                
                statusElement.style.display = 'none';
                btnElement.disabled = false;
                btnElement.textContent = 'Exporter WebM';
                this.isExporting = false;
            };
            
            // Démarrer l'enregistrement
            this.mediaRecorder.start();
            
            // Rendre les frames
            const startTime = Date.now();
            const duration = this.exportDuration * 1000;
            const frameInterval = 1000 / 60; // 60 FPS
            
            const renderLoop = () => {
                if (!this.isExporting) return;
                
                const elapsed = Date.now() - startTime;
                if (elapsed < duration) {
                    renderExportFrame();
                    setTimeout(renderLoop, frameInterval);
                } else {
                    if (this.mediaRecorder && this.mediaRecorder.state !== 'inactive') {
                        this.mediaRecorder.stop();
                    }
                }
            };
            
            renderLoop();
            
        } catch (error) {
            console.error('Erreur lors de l\'export:', error);
            statusElement.textContent = 'Erreur d\'export';
            btnElement.disabled = false;
            btnElement.textContent = 'Exporter WebM';
            this.isExporting = false;
            
            // Nettoyer en cas d'erreur
            if (this.exportRenderer) {
                this.exportRenderer.dispose();
                this.exportRenderer = null;
            }
        }
    }
    
    onWindowResize() {
        const width = this.container.clientWidth;
        const height = this.container.clientHeight;
        
        this.camera.aspect = width / height;
        this.camera.updateProjectionMatrix();
        
        this.renderer.setSize(width, height);
    }
}

// Initialiser l'application
const container = document.getElementById('canvas-container');
const app = new Letter3DObject(container, 'sphere', 'A');

