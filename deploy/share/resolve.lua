if ngx.var.host ~= "contest.zoj.kr" or ngx.req.get_method() ~= "GET" then return end
local code = ngx.var.uri:match("^/share/([a-zA-Z0-9_-]+)/?$")
if not code or #code ~= 11 then return end
local ok, result = pcall(ngx.location.capture, "/_zoj/resolve/" .. code)
if not ok or result.status ~= 200 then return end
local data = require("cjson.safe").decode(result.body or "")
local id = data and data.data and data.data.contest_id
if type(id) == "string" and id:match("^[a-zA-Z0-9_-]+$") then
    ngx.ctx.shareTarget = "/contests/" .. id
end
