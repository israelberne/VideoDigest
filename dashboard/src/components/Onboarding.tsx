import { useState } from 'react'

interface OnboardingProps {
  onComplete: () => void
}

const STEPS = [
  {
    emoji: '✦',
    title: '刷会的都是自个儿的',
    description: '视频消费追踪工具，让你知道刷了什么、学到了什么。',
  },
  {
    emoji: '🎬',
    title: '自动采集，不用手动',
    description: '安装插件后，在B站刷视频时自动记录播放时长和内容分类。',
  },
  {
    emoji: '📊',
    title: '回来看看数据',
    description: '每日时长、内容分类、偏好发现、周报月报，一目了然。',
  },
]

export function Onboarding({ onComplete }: OnboardingProps) {
  const [step, setStep] = useState(0)

  const isLast = step === STEPS.length - 1

  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '100vh',
        padding: '24px',
        textAlign: 'center',
      }}
    >
      <div
        style={{
          fontSize: '48px',
          marginBottom: '16px',
          animation: 'pulse 2s ease-in-out infinite',
        }}
      >
        {STEPS[step].emoji}
      </div>

      <h1
        className="gradient-text"
        style={{ fontSize: '24px', fontWeight: 700, marginBottom: '8px' }}
      >
        {STEPS[step].title}
      </h1>

      <p style={{ color: 'var(--text-dim)', fontSize: '14px', maxWidth: '280px', marginBottom: '32px' }}>
        {STEPS[step].description}
      </p>

      {/* Step indicators */}
      <div style={{ display: 'flex', gap: '8px', marginBottom: '24px' }}>
        {STEPS.map((_, i) => (
          <div
            key={i}
            style={{
              width: i === step ? '24px' : '8px',
              height: '8px',
              borderRadius: '4px',
              background: i === step ? 'var(--gradient-bubble)' : 'var(--border)',
              transition: 'width 0.3s, background 0.3s',
            }}
          />
        ))}
      </div>

      <button
        className="btn-primary"
        style={{ minWidth: '160px' }}
        onClick={() => {
          if (isLast) {
            onComplete()
          } else {
            setStep(step + 1)
          }
        }}
      >
        {isLast ? '开始使用' : '下一步'}
      </button>

      {!isLast && (
        <button
          onClick={onComplete}
          style={{
            marginTop: '12px',
            background: 'none',
            border: 'none',
            color: 'var(--text-muted)',
            fontSize: '12px',
            cursor: 'pointer',
            fontFamily: 'inherit',
          }}
        >
          跳过
        </button>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
      `}</style>
    </div>
  )
}
