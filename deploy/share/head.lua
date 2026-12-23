-- Read a small, precomputed local record only for HTML. No per-request server dependency.
if ngx.status ~= 200 or ngx.header.content_encoding or
    not string.find(ngx.header.content_type or "", "^text/html") then return end
local method = ngx.req.get_method()
if method ~= "GET" and method ~= "HEAD" then return end
local host = ngx.var.host
local path = ngx.var.uri:gsub("/+$", "")
if #path > 512 or path:find("^/api/") or path:find("^/problems%-api/") then return end

local root = "/data/zoj-share/catalog/live/"
local function read(file)
    local f = io.open(root .. file, "rb")
    if not f then return end
    local s = f:read("*a")
    f:close()
    return s
end
local function load(route)
    local h = require("resty.sha256"):new()
    h:update(host .. route)
    local bytes = read(require("resty.string").to_hex(h:final()))
    if bytes then return require("cjson.safe").decode(bytes) end
end
local function lookup()
    if (tonumber(read("fresh") or "") or 0) < ngx.time() then return end
    local variants = ngx.ctx.shareTarget and load(ngx.ctx.shareTarget) or load(path)
    if not variants then
        local generic = path:gsub("^(/problems/groups)/[^/]+$", "%1/:id")
            :gsub("^(/problems/workbooks)/[^/]+/edit$", "%1/:id/edit")
            :gsub("^(/problems/submissions)/[^/]+$", "%1/:id")
            :gsub("^(/problems/review)/[^/]+$", "%1/:id")
            :gsub("^(/problems/manage)/[^/]+$", "%1/:id")
            :gsub("^(/problems/revision%-requests)/[^/]+$", "%1/:id")
            :gsub("^(/admin/judge/submissions)/[^/]+$", "%1/:id")
            :gsub("^(/users)/[^/]+$", "%1/:id")
            :gsub("^(/share)/[^/]+$", "%1/:id")
            :gsub("^(/presentation/contests)/[^/]+$", "%1/:id")
            :gsub("^(/operator/contests)/[^/]+$", "%1/:id")
            :gsub("^(/operator/contests)/[^/]+/", "%1/:id/")
        if host == "editor.zoj.kr" then
            generic = path:gsub("^(/problems)/[^/]+/", "%1/:id/"):gsub("^(/problems)/[^/]+$", "%1/:id/overview")
        end
        if generic ~= path then variants = load(generic) end
    end
    if not variants then return end
    local args = ngx.req.get_uri_args(40)
    if args.scope == "invitations" and type(args.group) == "string" then
        local v = variants["scope=invitations&group=" .. args.group]
        if v then return v end
    end
    if type(args.topic)=="string" then
        local v = variants["topic="..args.topic.."&sort=difficulty_asc"]
        if v then return v end
    end
    for _,key in ipairs({"scope","tab","view","action","section","chapter","algorithm","sort","source"}) do
        local value = args[key]
        if type(value) == "string" and variants[key.."="..value] then return variants[key.."="..value] end
    end
    return variants[""]
end
local ok, tags = pcall(lookup)
if not ok then
    ngx.log(ngx.ERR, "ZOJ card catalogue lookup failed")
    return
end
if not tags then return end
ngx.header.content_length = nil
ngx.header.etag = nil
ngx.header.last_modified = nil
ngx.header.accept_ranges = nil
if method == "GET" then ngx.ctx.shareHead = tags end
