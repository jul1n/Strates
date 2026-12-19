<?php
declare(strict_types=1);

require_once dirname(__DIR__).'/lib/ReaderBlocks.php';

final class VeilleMobileView extends FreshRSS_View {
	/** @var list<array<string,mixed>> */
	public array $publications = [];
	public ?int $total = null;
	public bool $archiveReady = false;
	public bool $wordsAvailable = false;
	public string $scope = 'feeds';
}

final class FreshExtension_veille_Controller extends FreshRSS_ActionController {
	public function __construct() {
		parent::__construct(VeilleMobileView::class);
	}

	#[\Override]
	public function firstAction(): void {
		if (!FreshRSS_Auth::accessNeedsLogin() || !FreshRSS_Auth::hasAccess()) {
			Minz_Error::error(403);
			exit;
		}
		header('Cache-Control: private, no-store');
		header('Referrer-Policy: no-referrer');
		$this->view->_layout(null);
	}

	public function indexAction(): void {
		$view = $this->view;
		if (!$view instanceof VeilleMobileView) {
			throw new LogicException();
		}
		$scope = Minz_Request::paramString('scope');
		$view->scope = in_array($scope,['unread','stars','library'],true) ? $scope : 'feeds';
		$page = max(1,min(100000,Minz_Request::paramInt('page')));
		$term = mb_substr(Minz_Request::paramString('q',plaintext:true),0,256);
		$offset = ($page-1)*20;
		$sort = Minz_Request::paramString('chron') === 'old' ? 'old' : 'recent';
		if ($view->scope !== 'library') {
			$state = match ($view->scope) {
				'unread'=>FreshRSS_Entry::STATE_NOT_READ,
				'stars'=>FreshRSS_Entry::STATE_FAVORITE,
				default=>FreshRSS_Entry::STATE_ALL,
			};
			$requested = Minz_Request::paramString('feed');
			$ids = preg_match('/^[1-9][0-9]{0,9}(?:,[1-9][0-9]{0,9}){0,199}$/D',$requested)
				? array_values(array_unique(explode(',',$requested))) : [];
			if (!$ids && $requested !== '' && $requested !== '0') {
				throw new Minz_BadRequestException('Invalid feed selection');
			}
			$feed = count($ids) === 1 ? (int)$ids[0] : 0;
			$filters = $term === '' ? null : new FreshRSS_BooleanSearch($term);
			if (count($ids)>1) {
				$combined = new FreshRSS_BooleanSearch('');
				$combined->add(new FreshRSS_BooleanSearch('f:'.implode(',',$ids)));
				if ($filters !== null) $combined->add($filters);
				$filters = $combined;
			}
			$dao = FreshRSS_Factory::createEntryDao();
			if ($page === 1) {
				$folderId = Minz_Request::paramInt('folder');
				$counts = $dao->listFeedIdsMatching($state, $filters);
				$view->total = 0;
				foreach (FreshRSS_Factory::createFeedDao()->listFeeds() as $candidate) {
					if ($ids ? in_array((string)$candidate->id(), $ids, true) :
						($candidate->priority() >= FreshRSS_Feed::PRIORITY_CATEGORY && ($folderId <= 0 || $candidate->categoryId() === $folderId))) {
						$view->total += $counts[$candidate->id()] ?? 0;
					}
				}
			}
			$entries = $dao->listWhere(
				type:$feed ? 'f' : ($ids ? 'Z' : (Minz_Request::paramInt('folder') > 0 ? 'c' : 'A')),
				id:$feed ?: max(0,Minz_Request::paramInt('folder')),state:$state,
				filters:$filters,
				order:$sort === 'old' ? 'ASC' : 'DESC',limit:21,offset:$offset);
			foreach ($entries as $entry) {
				$view->publications[] = self::notice($entry);
			}
			$view->archiveReady = true;
			return;
		}
		$archive = new VeilleMobileDAO();
		$view->wordsAvailable = $archive->postgres();
		try {
			$total = null;
			$view->publications = iterator_to_array($archive->records($term,
				$view->wordsAvailable && Minz_Request::paramString('mode') === 'words',21,$offset,
				Minz_Request::paramInt('year'),$sort,Minz_Request::paramBoolean('doiOnly'), $total));
			$view->total = $total;
			$dao = FreshRSS_Factory::createEntryDao();
			foreach ($view->publications as $index => $record) {
				foreach ($record['sources'] as $source) {
					if ((int)$source['feed_id'] <= 0) continue;
					$entry = $dao->searchByGuid((int)$source['feed_id'], (string)$source['guid']);
					if ($entry === null) continue;
					$live = self::notice($entry);
					foreach (['id','feed','blocks','read','star','image','pdf','summary','link','author'] as $field) {
						if ($live[$field] !== null && $live[$field] !== '') $view->publications[$index][$field]=$live[$field];
					}
					break;
				}
			}
			$view->archiveReady = true;
		} catch (PDOException) {
			Minz_Log::warning('Veille Mobile: archive unavailable');
		}
	}

	/** JSON for the standalone reader. Identity is determined by firstAction and the session. */
	public function dataAction(): void {
		$this->indexAction();
		$v = $this->view;
		if (!$v instanceof VeilleMobileView) {
			throw new LogicException();
		}
		$folders = [];
		foreach (FreshRSS_Factory::createCategoryDao()->listSortedCategories(false) as $folder) {
			$folders[] = ['id'=>$folder->id(),'name'=>html_entity_decode($folder->name(), ENT_QUOTES | ENT_HTML5, 'UTF-8')];
		}
		$feeds = [];
		foreach (FreshRSS_Factory::createFeedDao()->listFeeds() as $feed) {
			$feeds[] = ['id'=>$feed->id(),'urlHash'=>hash('sha256',html_entity_decode($feed->url(false),ENT_QUOTES | ENT_HTML5,'UTF-8')),'icon'=>html_entity_decode($feed->favicon(true),ENT_QUOTES | ENT_HTML5,'UTF-8'),'unread'=>$feed->nbNotRead(),'folder'=>$feed->categoryId(),'name'=>html_entity_decode($feed->name(),ENT_QUOTES | ENT_HTML5,'UTF-8')];
		}
		$items = [];
		foreach (array_slice($v->publications,0,20) as $row) {
			$item = array_intersect_key($row, array_flip(['blocks','feed','id','title','author','source_name','summary','doi','read','star']));
			$item['key'] = isset($row['work_key']) ? hash('sha256', $row['work_key']) : null;
			$item['date'] = $row['metadata']['published'] ?? (empty($row['published']) ? '' : gmdate('Y-m-d',(int)$row['published']));
			$item['link'] = preg_match('~^https?://~i',$row['link']) ? $row['link'] : '';
			$item['sources'] = array_column($row['sources'],'source_name');
			$item['science'] = array_intersect_key($row['metadata'] ?? [],array_flip([
				'publisher','volume','issue','page','article-number','published-online','published-print',
				'orcid','issn','language','type','updates','relation',
			]));
			$item['image'] = $row['image'] ?? null;
			$item['pdf'] = $row['pdf'] ?? null;
			$item['refs'] = $row['metadata']['reference_dois'] ?? [];
			$items[] = $item;
		}
		header('Content-Type: application/json; charset=utf-8');
		header('X-Content-Type-Options: nosniff');
		header('Cache-Control: private, no-store');
		echo json_encode(['version'=>1,'admin'=>FreshRSS_Auth::hasAccess('admin'),'total'=>$v->total,'owner'=>self::owner(),'csrf'=>FreshRSS_Auth::csrfToken(),'folders'=>$folders,'feeds'=>$feeds,
			'ready'=>$v->archiveReady,'lexical'=>$v->wordsAvailable,'more'=>count($v->publications)>20,
			'items'=>$items],JSON_INVALID_UTF8_SUBSTITUTE | JSON_THROW_ON_ERROR);
		exit;
	}

	public function healthAction(): void {
		header('Content-Type: application/json');
		$dao = FreshRSS_Factory::createFeedDao();
		$list = [];
		foreach ($dao->listFeeds() as $feed) {
			$list[] = ['name'=>html_entity_decode($feed->name(),ENT_QUOTES | ENT_HTML5,'UTF-8'),
				'error'=>$feed->inError(),'published'=>$dao->newestArticlePublicationDate($feed->id()),'checked'=>$feed->lastUpdate()];
		}
		echo json_encode(['owner'=>self::owner(),'feeds'=>$list],JSON_THROW_ON_ERROR);
		exit;
	}

	public function notesAction(): void {
		header('Content-Type: application/json');
		if (!Minz_Request::isPost() || !FreshRSS_Auth::isCsrfOk() || ($_POST['owner'] ?? '') !== self::owner()) {
			http_response_code(403); exit;
		}
		$key = $_POST['key'] ?? '';
		if (!is_string($key) || !preg_match('/^[a-f0-9]{64}$/D',$key)) {
			http_response_code(400); exit;
		}
		$path = USERS_PATH . '/' . Minz_User::name() . '/strates-notes.json';
		$lock = fopen($path.'.lock','c');
		if (!$lock || !flock($lock,LOCK_EX)) { http_response_code(503); exit; }
		$all = is_file($path) ? json_decode((string)file_get_contents($path),true,512,JSON_THROW_ON_ERROR) : [];
		$current = $all[$key] ?? ['rev'=>0,'note'=>''];
		if (isset($_POST['note'])) {
			$note = $_POST['note'];
			if (!is_string($note) || mb_strlen($note)>6000 || !mb_check_encoding($note,'UTF-8')) {
				http_response_code(400); exit;
			}
			if (($_POST['rev'] ?? '') !== (string)$current['rev']) {
				http_response_code(409);
			} else {
				$current = ['rev'=>$current['rev']+1,'note'=>$note];
				$all[$key]=$current;
				$bytes=json_encode($all,JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
				if (strlen($bytes)>8388608) { http_response_code(413); exit; }
				$tmp=tempnam(dirname($path),'notes-');
				if (!$tmp || file_put_contents($tmp,$bytes)!==strlen($bytes) || !rename($tmp,$path)) {
					if ($tmp) { @unlink($tmp); }
					http_response_code(500); exit;
				}
			}
		}
		flock($lock,LOCK_UN);
		fclose($lock);
		echo json_encode($current,JSON_THROW_ON_ERROR);
		exit;
	}

	private static function owner(): string {
		return hash_hmac('sha256', 'strates-account:' . Minz_User::name(), FreshRSS_Context::systemConf()->salt);
	}

	/** Set the desired state. Replaying a confirmed change must not invert it. */
	public function syncAction(): void {
		header('Content-Type: application/json; charset=utf-8');
		header('Cache-Control: private, no-store');
		if (!Minz_Request::isPost() || !FreshRSS_Auth::isCsrfOk()
			|| !is_string($_POST['owner'] ?? null) || !hash_equals(self::owner(), $_POST['owner'])) {
			http_response_code(403);
			exit;
		}
		$id = $_POST['id'] ?? null;
		$kind = $_POST['kind'] ?? null;
		$state = $_POST['state'] ?? null;
		if (!is_string($id) || !preg_match('/^[0-9]{1,20}$/D', $id)
			|| !in_array($kind,['read','star'],true) || !in_array($state,['0','1'],true)) {
			http_response_code(400);
			exit;
		}
		$dao = FreshRSS_Factory::createEntryDao();
		$entry = $dao->searchById($id);
		if ($entry === null) {
			http_response_code(410);
			echo '{"gone":true}';
			exit;
		}
		$desired = $state === '1';
		if (($kind === 'read' ? $entry->isRead() : $entry->isFavorite()) !== $desired) {
			$updated = $kind === 'read' ? $dao->markRead($id,$desired) : $dao->markFavorite($id,$desired);
			if ($updated === false) {
				http_response_code(503);
				exit;
			}
		}
		echo '{"ok":true}';
		exit;
	}

	/** @return array<string,mixed> */
	private static function notice(FreshRSS_Entry $entry): array {
		$decode = static fn(string $text): string => html_entity_decode($text, ENT_QUOTES | ENT_HTML5, 'UTF-8');
		$link = $decode($entry->link());
		$key = VeilleMobilePublication::key(0,$entry->guid(),$link);
		$title = $decode($entry->title());
		$source = parse_url($link,PHP_URL_HOST) ?: 'RSS';
		$image = $decode($entry->thumbnail()['url'] ?? '');
		$blocks = ReaderBlocks::parse($entry->content(false),$link);
		$paragraphs = [];
		foreach ($blocks as $block) {
			if ($block[0]==='img' && !str_starts_with($image,'https://')) $image=$block[1];
			if (!in_array($block[0],['img','video','embed'],true)) $paragraphs[]=$block[1];
		}
		$pdf = preg_match('~\.pdf(?:[?#]|$)~i',$link) ? $link : '';
		foreach ($entry->enclosures() as $file) {
			if (($file['type'] ?? '') === 'application/pdf') {
				$pdf = $decode($file['url']);
			} elseif (str_starts_with($file['type'] ?? '','video/')) {
				$blocks[]=['video',$decode($file['url'])];
			}
		}
		return ['blocks'=>$blocks,'feed'=>$entry->feedId(),'image'=>str_starts_with($image,'https://') ? $image : null,
			'pdf'=>str_starts_with($pdf,'https://') ? $pdf : null,'id'=>$entry->id(),'read'=>$entry->isRead(),'star'=>$entry->isFavorite(),'title'=>$title,'author'=>$decode(implode('; ',$entry->authors())),'source_name'=>$source,
			'published'=>$entry->date(true),'metadata'=>null,'link'=>$link,
			'doi'=>str_starts_with($key,'doi:') ? substr($key,4) : null,
			'summary'=>mb_substr(implode("\n",$paragraphs),0,4000),
			'sources'=>[['source_name'=>$source,'title'=>$title]]];
	}
}
