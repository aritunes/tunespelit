param([string]$Source, [string]$Encoder='ffmpeg')
$ErrorActionPreference='Stop'
$dest=Join-Path $PSScriptRoot '../src/score'
New-Item -ItemType Directory -Force $dest | Out-Null
function Export-Theme($id,$name,$offset,$seconds,$speed,$hz,$attack,$release) {
  $end=$seconds-$release
  $filter="atempo=$speed,highpass=f=55,lowpass=f=$hz,aecho=0.8:0.76:310|727:0.21|0.12,atrim=duration=$seconds,loudnorm=I=-20:TP=-2:LRA=10,afade=t=in:d=$attack,afade=t=out:st=${end}:d=$release"
  & $Encoder -loglevel error -y -ss $offset -t ($seconds+2) -i (Join-Path $Source "$name.mp3") -map 0:a:0 -map_metadata -1 -af $filter -ar 44100 -ac 2 -b:a 96k (Join-Path $dest "$id.mp3")
  if ($LASTEXITCODE) {throw $name}
}
Export-Theme dusk 'Ari Pulkkinen - Evening Fairy Tale' 0 34 0.79 4300 2 6
Export-Theme photo 'Ari Pulkkinen - Romance' 0 18 0.8 3800 1 4
Export-Theme signal "Ari Pulkkinen - Alina's Goodbye" 2 27 0.91 5100 1 5
Export-Theme orbit 'Ari_Pulkkinen-Hope' 0 43 0.69 2100 5 8
Export-Theme garden 'Ari Pulkkinen - Garden of Remembrance' 0 46 0.75 3400 3 6
Export-Theme reunion 'Ari Pulkkinen - Nostalgic Reunion' 43 31 0.87 5200 2 6
Export-Theme light 'Ari_Pulkkinen_Dream_(Unelma)' 0 25 1 15000 1 5
