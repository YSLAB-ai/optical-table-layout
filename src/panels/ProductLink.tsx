import { productUrl } from '../utils/pilot'

export default function ProductLink({ url, partNumber }: { url: string; partNumber: string }) {
  const href = productUrl(url)
  if (!href) return <span className="truncate">{partNumber}</span>
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      draggable={false}
      title={'Open ' + partNumber + ' on the vendor website'}
      className="truncate text-[#8cc8ff] underline decoration-[#466d92] underline-offset-2 hover:text-white"
    >
      {partNumber}
    </a>
  )
}
