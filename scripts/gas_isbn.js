
function doGet(e) {
  var isbn = e.parameter.isbn;

  if (!isbn) {
    return createJsonResponse({ error: 'Missing ISBN parameter' }, 400);
  }

  try {
    var url = 'https://isbn.tw/' + encodeURIComponent(isbn);
    var response = UrlFetchApp.fetch(url, {
      muteHttpExceptions: true,
      followRedirects: true,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'text/html,application/xhtml+xml,application/xml;q=0.9,image/webp,*/*;q=0.8',
        'Accept-Language': 'zh-TW,zh;q=0.9,en-US;q=0.8,en;q=0.7'
      }
    });

    var html = response.getContentText("UTF-8");
    var statusCode = response.getResponseCode();

    if (statusCode !== 200) {
      return createJsonResponse({ error: 'Failed to fetch from isbn.tw. Status: ' + statusCode }, 500);
    }

    // 根據 isbn.tw 的 HTML 結構 `<dt>欄位</dt><dd>內容</dd>`
    var bookInfo = {
      isbn: isbn,
      title: extractByRegex(html, /<h1[^>]*>([\s\S]*?)<\/h1>/i) || extractOgMeta(html, 'title'),
      author: extractByRegex(html, /<dt[^>]*>\s*作者\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      publisher: extractByRegex(html, /<dt[^>]*>\s*出版社\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      publishDate: extractByRegex(html, /<dt[^>]*>\s*出版日期\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      publishPlace: extractByRegex(html, /<dt[^>]*>\s*出版地\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      edition: extractByRegex(html, /<dt[^>]*>\s*版本\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      binding: extractByRegex(html, /<dt[^>]*>\s*裝訂\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      rating: extractByRegex(html, /<dt[^>]*>\s*分級\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      language: extractByRegex(html, /<dt[^>]*>\s*語言\s*<\/dt>\s*<dd[^>]*>([\s\S]*?)<\/dd>/i),
      imageUrl: extractOgMeta(html, 'image'),
      description: extractOgMeta(html, 'description')
    };

    // 清理字串 (去除 HTML Tags 與多餘空白)
    for (var key in bookInfo) {
      if (bookInfo[key]) {
        // 將 "2026年05月01日" 轉換為 "2026-05-01" 格式
        if (key === 'publishDate') {
          var dateStr = bookInfo[key].replace(/<[^>]+>/g, '').trim();
          var matched = dateStr.match(/(\d{4})年(\d{1,2})月(\d{1,2})日/);
          if (matched) {
             var y = matched[1];
             var m = matched[2].length === 1 ? '0' + matched[2] : matched[2];
             var d = matched[3].length === 1 ? '0' + matched[3] : matched[3];
             bookInfo[key] = y + '-' + m + '-' + d;
          } else {
             bookInfo[key] = dateStr;
          }
        } else {
          bookInfo[key] = bookInfo[key].replace(/<[^>]+>/g, '').trim();
        }
      }
    }

    return createJsonResponse({ data: bookInfo }, 200);

  } catch (error) {
    return createJsonResponse({ error: error.toString() }, 500);
  }
}

// 建立 CORS 友善的 JSON Response
function createJsonResponse(data, statusCode) {
  var output = ContentService.createTextOutput(JSON.stringify(data));
  output.setMimeType(ContentService.MimeType.JSON);
  return output;
}

// 輔助函數：正則提取
function extractByRegex(html, regex) {
  var match = html.match(regex);
  return match && match[1] ? match[1].trim() : '';
}

// 輔助函數：提取 Open Graph Meta 標籤
function extractOgMeta(html, property) {
  var regex = new RegExp('<meta\\s+(?:property|name)=[\'"]og:' + property + '[\'"]\\s+content=[\'"]([^\'"]+)[\'"]', 'i');
  var match = html.match(regex);
  if (match) return match[1].trim();

  // 嘗試反向順序 (content="..." property="og:...")
  var regexRev = new RegExp('<meta\\s+content=[\'"]([^\'"]+)[\'"]\\s+(?:property|name)=[\'"]og:' + property + '[\'"]', 'i');
  var matchRev = html.match(regexRev);
  return matchRev && matchRev[1] ? matchRev[1].trim() : '';
}
