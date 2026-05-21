interface CategoryBreakdownProps {
  breakdown: Record<string, number>
  totalDuration: number
}

const CAT_COLORS = ['#FF69B4', '#8A2BE2', '#00BFFF', '#7A7A9E', '#FF69B4', '#8A2BE2', '#00BFFF']

const CAT_INSIGHTS: Record<string, string> = {
  '美食': '是不是该下厨了？',
  '游戏': '手感不错，下次继续？',
  '科技': '学到了新东西吧？',
  '知识': '涨知识了，值！',
  '生活': '生活小妙招又多了几个',
  '娱乐': '笑一笑，十年少',
  '音乐': '耳朵怀孕了',
  '运动': '看完是不是也想动一动？',
  '搞笑': '笑到肚子疼了吧',
  '时尚': '又学到了穿搭技巧',
  '动漫': '二次元的世界真精彩',
  '影视': '追剧追到停不下来',
  '纪录片': '看完感觉自己变聪明了',
  '汽车': '车迷的快乐时光',
  '宠物': '毛茸茸的治愈系',
  '手工': '动手能力又提升了',
  '舞蹈': '看完想跳舞了',
  '鬼畜': '脑洞大开',
  '时尚美妆': '变美秘籍又多了',
  '母婴': '育儿知识储备增加',
  '读书': '精神食粮吃饱了',
  '职场': '职场技能又升级了',
  '设计': '审美又提高了',
  '摄影': '构图灵感来了',
  '修驴蹄子': '你最近迷上了这个，连续好几天了',
}

function getInsight(category: string, pct: number): { prefix: string; highlight: string; suffix: string } {
  const suffix = CAT_INSIGHTS[category] || '越刷越上头'
  return { prefix: '你最爱的还是', highlight: category, suffix: `——${category}占 ${pct}%，${suffix}` }
}

export function CategoryBreakdown({ breakdown, totalDuration }: CategoryBreakdownProps) {
  const entries = Object.entries(breakdown).sort(([, a], [, b]) => b - a)
  if (entries.length === 0) return null

  const topEntry = entries[0]
  const topPct = totalDuration > 0 ? Math.round((topEntry[1] / totalDuration) * 100) : 0
  const insight = getInsight(topEntry[0], topPct)

  return (
    <div className="cat-stack">
      <div className="cat-stack-bar">
        {entries.map(([, dur], i) => (
          <div
            key={i}
            className="cat-segment"
            style={{
              width: `${(dur / totalDuration) * 100}%`,
              background: `linear-gradient(135deg, ${CAT_COLORS[i % CAT_COLORS.length]}, ${CAT_COLORS[(i + 1) % CAT_COLORS.length]})`,
            }}
          />
        ))}
      </div>

      <div className="cat-legend">
        {entries.map(([cat, dur], i) => {
          const pct = Math.round((dur / totalDuration) * 100)
          return (
            <div key={cat} className="cat-legend-item">
              <div className="cat-legend-dot" style={{ background: CAT_COLORS[i % CAT_COLORS.length] }} />
              {cat}
              <span className="cat-legend-pct">{pct}%</span>
            </div>
          )
        })}
      </div>

      <div className="cat-insight">
        {insight.prefix}<strong>{insight.highlight}</strong>{insight.suffix}
      </div>
    </div>
  )
}