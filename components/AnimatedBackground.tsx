"use client"

import { useEffect, useRef } from 'react'

interface Shape {
    x: number
    y: number
    size: number
    speedX: number
    speedY: number
    rotation: number
    rotationSpeed: number
    opacity: number
    type: 'circle' | 'leaf' | 'ring'
}

export default function AnimatedBackground() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const shapesRef = useRef<Shape[]>([])
    const mouseRef = useRef({ x: 0, y: 0 })
    const animationRef = useRef<number>()

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return

        const ctx = canvas.getContext('2d', { alpha: true })
        if (!ctx) return

        // Set canvas size
        const updateSize = () => {
            canvas.width = window.innerWidth
            canvas.height = window.innerHeight
        }
        updateSize()
        window.addEventListener('resize', updateSize)

        // Initialize shapes
        const initShapes = () => {
            shapesRef.current = []
            const numShapes = Math.floor((canvas.width * canvas.height) / 25000) // Responsive density

            for (let i = 0; i < numShapes; i++) {
                shapesRef.current.push({
                    x: Math.random() * canvas.width,
                    y: Math.random() * canvas.height,
                    size: Math.random() * 30 + 15,
                    speedX: (Math.random() - 0.5) * 0.3,
                    speedY: (Math.random() - 0.5) * 0.3,
                    rotation: Math.random() * Math.PI * 2,
                    rotationSpeed: (Math.random() - 0.5) * 0.01,
                    opacity: Math.random() * 0.15 + 0.05,
                    type: ['circle', 'leaf', 'ring'][Math.floor(Math.random() * 3)] as Shape['type']
                })
            }
        }
        initShapes()

        // Mouse interaction
        const handleMouseMove = (e: MouseEvent) => {
            mouseRef.current = { x: e.clientX, y: e.clientY }
        }
        window.addEventListener('mousemove', handleMouseMove)

        // Draw leaf shape
        const drawLeaf = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, rotation: number, opacity: number) => {
            ctx.save()
            ctx.translate(x, y)
            ctx.rotate(rotation)
            ctx.beginPath()
            ctx.moveTo(0, -size / 2)
            ctx.bezierCurveTo(size / 2, -size / 3, size / 2, size / 3, 0, size / 2)
            ctx.bezierCurveTo(-size / 2, size / 3, -size / 2, -size / 3, 0, -size / 2)
            ctx.fillStyle = `rgba(22, 163, 74, ${opacity})`
            ctx.fill()
            ctx.restore()
        }

        // Draw circle
        const drawCircle = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, opacity: number) => {
            ctx.beginPath()
            ctx.arc(x, y, size / 2, 0, Math.PI * 2)
            ctx.fillStyle = `rgba(162, 173, 145, ${opacity})`
            ctx.fill()
        }

        // Draw ring
        const drawRing = (ctx: CanvasRenderingContext2D, x: number, y: number, size: number, opacity: number) => {
            ctx.beginPath()
            ctx.arc(x, y, size / 2, 0, Math.PI * 2)
            ctx.strokeStyle = `rgba(22, 163, 74, ${opacity})`
            ctx.lineWidth = 2
            ctx.stroke()
        }

        // Animation loop
        const animate = () => {
            ctx.clearRect(0, 0, canvas.width, canvas.height)

            shapesRef.current.forEach(shape => {
                // Mouse repulsion effect
                const dx = mouseRef.current.x - shape.x
                const dy = mouseRef.current.y - shape.y
                const distance = Math.sqrt(dx * dx + dy * dy)
                const repelRadius = 150

                if (distance < repelRadius && distance > 0) {
                    const force = (repelRadius - distance) / repelRadius * 2
                    shape.x -= (dx / distance) * force
                    shape.y -= (dy / distance) * force
                }

                // Update position
                shape.x += shape.speedX
                shape.y += shape.speedY
                shape.rotation += shape.rotationSpeed

                // Wrap around edges
                if (shape.x < -50) shape.x = canvas.width + 50
                if (shape.x > canvas.width + 50) shape.x = -50
                if (shape.y < -50) shape.y = canvas.height + 50
                if (shape.y > canvas.height + 50) shape.y = -50

                // Draw shape
                switch (shape.type) {
                    case 'leaf':
                        drawLeaf(ctx, shape.x, shape.y, shape.size, shape.rotation, shape.opacity)
                        break
                    case 'circle':
                        drawCircle(ctx, shape.x, shape.y, shape.size, shape.opacity)
                        break
                    case 'ring':
                        drawRing(ctx, shape.x, shape.y, shape.size, shape.opacity)
                        break
                }
            })

            animationRef.current = requestAnimationFrame(animate)
        }
        animate()

        return () => {
            window.removeEventListener('resize', updateSize)
            window.removeEventListener('mousemove', handleMouseMove)
            if (animationRef.current) {
                cancelAnimationFrame(animationRef.current)
            }
        }
    }, [])

    return (
        <canvas
            ref={canvasRef}
            style={{
                position: 'fixed',
                top: 0,
                left: 0,
                width: '100%',
                height: '100%',
                pointerEvents: 'none',
                zIndex: 0
            }}
        />
    )
}
