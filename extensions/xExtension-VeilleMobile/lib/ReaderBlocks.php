<?php
declare(strict_types=1);

/** Build inert data only. Never return arbitrary HTML or fetch a publisher URL. */
final class ReaderBlocks {
	public static function parse(string $html, string $link): array {
		if (!preg_match('~<[a-zA-Z][^>]*>~',$html)) {
			$plain = html_entity_decode(mb_strcut($html,0,100000),ENT_QUOTES | ENT_HTML5,'UTF-8');
			return [['p',preg_replace('/(?:\r?\n[\p{Z}\t]*)+/u',"\n",$plain) ?? $plain]];
		}
		$doc = new DOMDocument();
		if (!$doc->loadHTML('<!doctype html><meta charset="utf-8"><body>'.mb_strcut($html,0,500000),
			LIBXML_NONET | LIBXML_NOERROR | LIBXML_NOWARNING | LIBXML_COMPACT)) {
			return [];
		}
		$blocks = [];
		$text = '';
		$length = $media = 0;
		$origin = preg_match('~^https://[^/?#]+~i',$link,$m) ? $m[0] : '';
		$flush = static function(string $kind = 'p') use (&$blocks,&$text,&$length): void {
			$value = trim($kind === 'pre' ? $text : (preg_replace('/[\s\p{Z}\x{200B}\x{FEFF}]+/u',' ',$text) ?? ''));
			$text = '';
			if ($value !== '' && $length < 100000) {
				$value = mb_strcut($value,0,100000-$length);
				$blocks[] = [$kind,$value];
				$length += strlen($value);
			}
		};
		$walk = static function(DOMNode $node) use (&$walk,&$text,&$blocks,&$length,&$media,$flush,$origin): void {
			if ($length>=100000 || count($blocks)>=1500) return;
			if ($node instanceof DOMText) {
				$text .= $node->data;
				return;
			}
			if (!$node instanceof DOMElement) return;
			$tag = strtolower($node->tagName);
			if (in_array($tag,['script','style','template','svg','noscript','form','head'],true)) return;
			$kind = match($tag) {
				'h1','h2','h3','h4','h5','h6'=>'h4','li','pre','blockquote','figcaption'=>$tag,
				'p','br','hr','div','section','article','figure','tr'=>'p',default=>'',
			};
			if ($kind !== '') $flush();
			if ($tag === 'pre') {
				$text = $node->textContent;
			} else {
				if ($media<32 && in_array($tag,['img','iframe','video','source','a','embed'],true)) {
					$url = trim($node->getAttribute('data-src') ?: $node->getAttribute($tag==='a'?'href':'src'));
					if (str_starts_with($url,'//')) $url='https:'.$url;
					elseif (str_starts_with($url,'/')) $url=$origin.$url;
					if (strlen($url)<=2048 && str_starts_with($url,'https://') && filter_var($url,FILTER_VALIDATE_URL)) {
						$type = match(true) {
							$tag==='img' => 'img',
							$tag==='video' || ($tag==='source' && $node->parentNode?->nodeName==='video') => 'video',
							$tag!=='source' && preg_match('~^https://(?:(?:www\.|m\.)?(?:youtube(?:-nocookie)?\.com|youtu\.be)|(?:player\.|www\.)?vimeo\.com|(?:www\.)?dailymotion\.com|dai\.ly)/~i',$url)===1 => 'embed',
							default => '',
						};
						if ($type!=='' && !($type==='img' && in_array($node->getAttribute('width'),['0','1'],true))) {
							if ($tag!=='a') $flush();
							$blocks[]=[$type,$url,mb_substr($node->getAttribute('alt'),0,200)];
							$media++;
						}
					}
				}
				foreach ($node->childNodes as $child) $walk($child);
				if ($tag==='td' || $tag==='th') $text.=' · ';
			}
			if ($kind !== '') $flush($kind);
		};
		$body=$doc->getElementsByTagName('body')->item(0);
		if ($body) $walk($body);
		$flush();
		return $blocks;
	}
}
