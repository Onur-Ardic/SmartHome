import { AudioWaveform } from "lucide-react";
export function Brand() {
  return (
    <div className="brand">
      <i>
        <AudioWaveform size={22} />
      </i>
      SmartHome <small>ENERGY AI</small>
    </div>
  );
}
export function Blueprint() {
  return (
    <svg
      className="blueprint"
      viewBox="0 0 440 255"
      aria-label="Akıllı ev enerji ağı"
      role="img"
    >
      <defs>
        <pattern id="grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" fill="#50746c" />
        </pattern>
      </defs>
      <rect width="440" height="255" fill="url(#grid)" />
      <g fill="none" strokeLinejoin="round" strokeWidth="2">
        <path
          d="m28 191 177-82 202 70-173 71Z"
          fill="#183c37"
          stroke="#628b79"
        />
        <path
          d="m104 127 94-45 106 39v63l-96 46-104-39Z"
          fill="#23574b"
          stroke="#a6cab0"
        />
        <path
          d="m93 129 47-73 98-41 78 106-104 47Z"
          fill="#2e6355"
          stroke="#c6e6bb"
        />
        <path
          d="m140 56 72 112v61m0-61 104-47m-171-57 99-42m-87 59 97-42m-83 61 99-43m-85 63 99-44m-84 66 99-44m-114-81 74 105m-46-118 76 105"
          stroke="#95b89c"
        />
        <path
          d="m227 174 27-12v43l-27 14zM268 155l23-10v23l-23 11zM121 150l29 11v23l-29-11z"
          fill="#d7ef99"
          stroke="#bddf9f"
        />
        <g stroke="#c6f179">
          <path
            d="m54 144 30 12v32l42 13M338 82v45l-34 16M320 192l42 15 28-12"
            strokeDasharray="4 5"
          />
          <circle cx="53" cy="143" r="6" />
          <circle cx="338" cy="80" r="6" />
          <circle cx="392" cy="194" r="6" />
        </g>
      </g>
    </svg>
  );
}
