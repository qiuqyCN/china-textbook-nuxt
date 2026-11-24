export function formatBytes(bytes: number) {
  if (!bytes) return '0 MB'
  const units = ['B', 'KB', 'MB', 'GB']
  const index = Math.min(Math.floor(Math.log(bytes) / Math.log(1024)), units.length - 1)
  const value = bytes / (1024 ** index)
  return `${value.toFixed(index >= 2 && value < 10 ? 1 : 0)} ${units[index]}`
}

export function formatDate(value: string | number) {
  return new Intl.DateTimeFormat('zh-CN', { year: 'numeric', month: 'short', day: 'numeric' }).format(new Date(value))
}

export function subjectTone(subject: string) {
  const tones = [
    'bg-[#814b3c] text-[#f7eddb]',
    'bg-[#405d56] text-[#edf1df]',
    'bg-[#4b5f78] text-[#eef0e4]',
    'bg-[#77633c] text-[#f6edda]',
    'bg-[#674f68] text-[#f3ebdf]',
  ]
  const index = [...subject].reduce((total, character) => total + (character.codePointAt(0) || 0), 0) % tones.length
  return tones[index]
}

export function bookLocation(book: { stage: string, grade: string, semester: string }) {
  return [book.grade !== '其他' ? book.grade : book.stage, book.semester !== '其他' ? book.semester : ''].filter(Boolean).join(' · ')
}
