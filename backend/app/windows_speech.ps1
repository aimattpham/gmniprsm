param([string]$OutputPath, [switch]$AudibleTest)
$ErrorActionPreference = 'Stop'
[Console]::InputEncoding = New-Object System.Text.UTF8Encoding($false)
Add-Type -AssemblyName System.Speech
$synth = New-Object System.Speech.Synthesis.SpeechSynthesizer
try {
    $synth.Rate = 0
    $synth.Volume = 100
    if ($AudibleTest) {
        $synth.SetOutputToDefaultAudioDevice()
        $synth.Speak('GMNI PRSM Windows voice test.')
    } else {
        if (-not $OutputPath) { throw 'An output file is required.' }
        $message = [Console]::In.ReadToEnd()
        if (-not $message.Trim()) { throw 'Speech text is empty.' }
        $synth.SetOutputToWaveFile($OutputPath)
        $synth.Speak($message)
    }
} finally {
    $synth.Dispose()
}
