local tags = ngx.ctx.shareHead
if not tags then return end
local bytes = (ngx.ctx.shareBuffer or "") .. (ngx.arg[1] or "")
local stop = bytes:find("</head>", 1, true)
if not stop and not ngx.arg[2] and #bytes < 131072 then
    ngx.ctx.shareBuffer = bytes
    ngx.arg[1] = nil
    return
end
ngx.ctx.shareBuffer = nil
ngx.ctx.shareHead = nil
-- Preserve scripts, structured data, CSP, verification tags and the complete page body.
local function rewrite()
    if not stop then return bytes end
    local head = bytes:sub(1,stop-1)
    local clean = ngx.re.gsub(head, [[<(script|style)\b[^>]*>.*?</\1>(*SKIP)(*F)|<title\b[^>]*>.*?</title>|<meta\b(?=[^>]*\b(?:name|property)\s*=\s*["'](?:robots|description|og:[^"']+|twitter:[^"']+)["'])[^>]*>|<link\b(?=[^>]*\brel\s*=\s*["']canonical["'])[^>]*>]], "", "isjo")
    if not clean then return bytes end
    local _, endTag = clean:find("<meta[^>]*charset[^>]*>")
    if not endTag then _, endTag = clean:find("<head[^>]*>") end
    if not endTag then return bytes end
    return clean:sub(1,endTag) .. "\n" .. tags .. "\n" .. clean:sub(endTag+1) .. bytes:sub(stop)
end
local ok, output = pcall(rewrite)
ngx.arg[1] = ok and output or bytes
