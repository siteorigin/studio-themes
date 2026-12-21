<script>
	/**
	 * An open enquiry, a request sheet or a job drawn in the language of the trade. Before the first field a
	 * disconnected form gives another way to get in touch. Once connected, the service answers below the button.
	 *
	 * Its behaviour is the contract's, and Studio reads parts of this source as written (the service settings, how
	 * fields are named, the refusals, the WebMCP pieces): keep them as they are when restyling. The form sends to a form
	 * service's HTTPS endpoint (or one of the site's own /api/ endpoints), to Web3Forms or to Netlify Forms, and cannot
	 * send until it is connected, while two fields share a name, or while a question has nothing to choose. Without
	 * JavaScript it is an ordinary post the browser checks, which takes spaces alone as an answer (the form service has
	 * to refuse those); with it, the form checks each field, says what is wrong under
	 * it and moves to the first, then sends in the background and says how it went. A honeypot catches most bots, and a
	 * Turnstile site key adds Cloudflare's check for a service that verifies it. Once sent it can take the visitor to a
	 * page of the site or a web address, and it tells the site's analytics (siteorigin:form-submitted, by form name) and
	 * the site's draft keeper (data-keep-draft, draftsendstart, draftsendfailed, draftsendstate).
	 */
	import { flushSync, tick } from 'svelte';
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import { afterNavigate } from '$app/navigation';
	import { has, isDate } from '../runtime/util.js';
	import { visitorText } from '../runtime/visitor-text.js';
	import { siteAddress } from '../runtime/site-address.js';
	import SoRichText from '../runtime/RichText.svelte';
	import SoLink from '../runtime/Link.svelte';
	import SoTurnstile from '../runtime/Turnstile.svelte';

	let {
		eyebrow = '',
		heading = 'Send us a message',
		headingLevel = 'h2',
		lead = 'Tell us what needs doing, where the job is and how to reach you.',
		provider = 'endpoint',
		endpoint = '',
		accessKey = '',
		turnstileSiteKey = '',
		formName = 'contact',
		fields,
		submitLabel = '',
		successMessage = '',
		errorMessage = '',
		privacyNotice,
		redirect = null,
		fallbackLabel = '',
		fallbackLink = null,
		variant_tone = 'default',
		variant_frame = 'open',
		houseAnswers = 'kit',
		gardenAnswers = 'kit',
		rotaAnswers = 'kit',
		dogAnswers = 'kit',
		so_text,
		so_o = undefined,
		so_id = undefined,
		so_appear = undefined,
		so_stagger = undefined,
		class: className = ''
	} = $props();

	const uid = $props.id();
	// Each arrival on a page, the form's first included: a form in the header or footer stays as the visitor moves on.
	let visits = 0;
	// Set while the page after sending waits for the analytics' reports (count).
	let leaving = null;
	// The visitor moved on: a send's wait for the page after sending no longer holds this form back.
	afterNavigate(() => (visits++, (leaving = null)));
	let status = $state('idle');
	// What is wrong with each field, by its position, from the last attempt to send.
	let problems = $state({});
	// The browser checks the fields until the page is live; from then on the form does, so it can say what is wrong.
	let live = $state(false);
	// The visitor's own date, once the page is live: a date field whose earliest date is "today" takes the day it is
	// filled in, never the day the site was built, so without JavaScript it has no earliest date. A form left open past
	// midnight moves it on when a date field is focused, so its picker offers the right days, and again when it is sent.
	let today = $state();
	$effect(() => {
		live = true;
		today = localDay();
	});
	// What the form says of its own progress, in the language of the page.
	const text = visitorText();

	const HONEYPOT = { endpoint: '_gotcha', web3forms: 'botcheck', netlify: 'bot-field' };
	// Names the services or the form itself use; a visible field never takes one of them.
	const RESERVED = ['_gotcha', 'botcheck', 'bot-field', 'form-name', 'access_key', 'subject', 'from_name', 'redirect', 'cf-turnstile-response'];
	const AUTOCOMPLETE = { email: 'email', tel: 'tel', url: 'url' };
	// The short answers an input of their own type takes; any other is text.
	// Three dogs drawn to one scale, standing on one line: where each starts, how wide it is, its top, its body and its neckerchief.
	const DOGS = [
		[20, 280, 620, 'M92 633C92 633 95 636 97 636C100 637 103 633 106 633C109 635 110 639 113 642C116 643 119 644 122 645C127 645 132 643 136 645C143 648 150 654 155 660C156 662 156 664 156 667C154 671 149 679 149 679C149 679 141 677 141 677C141 677 140 678 140 679C142 692 143 705 147 717C149 721 154 723 156 727C157 729 155 731 156 732C158 735 162 735 165 737C166 739 166 743 168 744C173 746 179 747 185 748C202 750 219 752 236 752C238 752 241 749 242 747C245 744 248 740 249 736C250 729 250 715 250 715C250 715 258 717 260 720C264 724 266 729 267 735C269 740 269 745 268 751C266 757 259 763 259 770C260 779 268 786 270 795C271 797 268 799 268 802C269 806 272 810 272 814C272 816 269 818 270 820C271 829 273 838 276 846C279 852 288 857 289 864C292 881 291 899 288 917C287 920 282 921 279 921C272 921 257 918 257 918C257 918 257 912 259 909C261 905 267 904 269 900C271 895 270 890 269 885C268 880 267 874 264 869C259 863 247 853 247 853C247 853 253 864 252 869C251 885 248 899 243 914C242 916 239 918 236 918C228 919 212 916 212 916C212 916 213 907 216 904C218 900 225 901 227 897C230 890 230 882 230 875C230 870 228 865 225 861C221 856 216 853 212 848C209 843 206 838 204 832C203 830 202 826 202 826C202 826 196 829 194 829C192 829 190 826 190 826C190 826 176 837 176 837C176 837 172 833 172 833C172 833 165 838 165 838C165 838 161 834 161 834C161 834 161 841 160 845C159 846 156 846 156 846C156 846 158 854 158 858C157 860 154 860 153 862C152 866 155 871 154 875C154 876 151 877 150 878C149 881 151 885 150 888C150 890 147 891 146 893C144 902 140 919 140 919C140 919 125 922 117 921C114 921 108 917 108 917C108 917 110 910 112 908C115 904 120 904 123 900C125 897 126 893 126 890C127 880 126 870 126 860C126 854 125 848 124 842C123 841 121 839 121 839C121 839 117 872 114 888C111 897 108 907 103 915C101 918 97 918 94 918C87 918 72 915 72 915C72 915 74 906 76 903C80 900 86 901 89 897C93 892 94 886 94 880C95 860 93 840 91 820C91 817 89 812 89 812C89 812 85 818 85 818C85 818 81 813 81 810C79 803 81 788 81 788C81 788 74 792 74 792C74 792 73 789 73 788C73 784 74 780 76 776C78 771 84 762 84 762C84 762 76 757 76 757C76 757 86 741 86 741C86 741 81 738 81 736C81 729 86 722 85 715C85 712 79 709 79 709C79 709 74 715 71 716C69 717 67 713 64 714C62 714 57 718 57 718C57 718 56 715 55 714C52 712 47 711 43 709C40 706 37 702 35 697C33 694 32 691 32 687C33 681 32 671 37 667C46 661 59 666 69 662C72 661 74 653 74 653C74 653 68 649 68 649C68 649 71 646 72 644C73 642 71 640 71 640C71 640 77 640 80 639C82 638 83 636 83 636C83 636 88 637 88 637C88 637 92 633 92 633Z', 'M85 706Q112 728 148 716L152 733Q133 745 116 745L98 782L80 728Z'],
		[370, 478, 410, 'M470 421C476 421 482 421 487 422C493 423 500 424 506 427C513 432 520 437 526 444C530 449 532 455 533 461C536 467 536 475 538 482C543 493 552 502 555 514C559 524 557 537 560 548C564 558 571 568 577 577C579 580 583 583 586 585C591 588 596 591 601 593C609 595 617 597 625 598C653 601 681 601 709 604C715 604 721 607 727 609C735 614 744 618 751 625C758 631 764 639 768 647C776 663 778 681 786 696C792 707 809 724 809 724C809 724 802 729 802 729C802 729 823 752 833 764C835 767 836 775 836 775C836 775 832 776 832 776C832 776 835 786 835 791C835 796 834 800 832 804C830 810 827 816 822 820C818 824 808 829 808 829C808 829 806 807 806 807C806 807 799 809 799 809C799 809 787 788 787 788C787 788 787 795 787 795C787 795 784 795 784 794C778 784 768 762 768 762C768 762 767 777 767 784C767 789 768 793 770 797C771 803 773 808 776 813C780 819 788 824 789 831C793 849 792 868 793 886C793 887 792 890 792 890C792 890 788 890 788 890C788 890 788 903 786 909C786 912 785 917 782 918C771 922 759 921 748 921C744 921 740 921 737 919C735 918 735 915 735 913C736 908 738 903 742 899C745 895 752 897 753 892C757 884 756 874 755 865C754 856 751 847 746 839C743 834 733 826 733 826C733 826 737 835 737 840C736 854 733 869 730 883C730 885 728 890 728 890C728 890 724 889 724 889C724 889 720 906 717 914C716 916 715 917 713 918C708 919 704 919 699 919C689 918 670 915 670 915C670 915 671 904 675 900C679 894 689 895 693 889C698 882 698 873 699 865C700 858 699 852 698 845C697 840 696 835 694 830C689 823 682 819 677 812C673 806 669 791 669 791C669 791 666 797 666 797C666 797 663 794 662 793C661 789 659 785 659 781C658 774 659 760 659 760C659 760 655 758 653 759C649 760 645 762 642 764C639 765 634 767 634 767C634 767 632 758 632 758C632 758 606 776 606 776C606 776 603 769 603 769C603 769 593 782 593 782C593 782 580 777 580 777C580 777 585 795 585 795C585 795 578 796 578 796C578 796 585 812 587 820C588 823 586 829 586 829C586 829 576 826 576 826C576 826 582 840 583 848C584 852 583 857 581 861C580 865 576 870 576 870C576 870 570 860 570 860C570 860 571 869 571 874C570 880 569 886 567 891C565 895 559 900 559 900C559 900 555 891 555 891C555 891 553 914 544 919C534 926 519 922 507 921C503 921 494 917 494 917C494 917 494 912 495 910C496 906 498 902 501 899C505 895 512 895 515 891C519 884 519 876 519 869C518 848 517 827 512 806C510 800 498 793 498 793C498 793 504 801 505 806C505 829 502 852 499 875C498 880 495 889 495 889C495 889 491 885 491 885C491 885 487 904 484 914C483 915 481 917 480 918C476 919 473 919 469 919C462 919 454 920 447 919C443 919 435 915 435 915C435 915 436 906 438 901C440 898 442 896 445 894C449 892 454 894 457 891C460 887 462 882 462 877C464 865 466 853 465 841C465 839 459 838 459 838C459 838 462 832 462 829C462 827 459 825 459 823C459 813 461 804 461 794C461 788 461 782 458 777C457 773 452 773 450 770C447 766 444 762 443 757C440 749 438 731 438 731C438 731 431 746 431 746C431 746 424 736 422 730C419 724 419 717 419 710C420 702 424 686 424 686C424 686 413 698 413 698C413 698 410 688 410 682C410 677 412 672 414 667C419 657 427 648 432 637C433 636 430 634 430 634C430 634 422 643 422 643C422 643 420 636 420 633C420 630 423 627 422 624C422 622 418 620 418 620C418 620 426 609 428 602C430 597 430 585 430 585C430 585 424 589 424 589C424 589 423 580 425 576C426 569 432 564 434 558C435 553 434 547 436 542C438 533 444 525 447 516C447 515 446 513 445 512C435 511 425 512 415 510C410 509 405 507 401 504C395 500 390 496 387 490C384 482 382 473 382 464C382 461 385 458 387 457C400 453 416 456 428 450C436 446 437 433 445 428C452 423 462 423 470 421Z', 'M440 520Q500 552 559 541L573 572Q535 590 500 589L466 655L430 560Z'],
		[917, 598, 90, 'M1066 101C1066 101 1069 107 1072 108C1076 108 1079 104 1083 104C1087 104 1092 104 1096 106C1099 107 1103 113 1103 113C1103 113 1094 117 1094 117C1094 117 1115 123 1124 128C1127 129 1130 136 1130 136C1130 136 1123 137 1123 137C1123 137 1132 144 1135 149C1139 157 1138 166 1142 174C1145 178 1149 182 1153 185C1158 187 1170 188 1170 188C1170 188 1162 196 1161 201C1161 207 1167 212 1168 218C1169 224 1168 231 1166 236C1165 241 1158 249 1158 249C1158 249 1151 233 1151 233C1151 233 1146 248 1147 256C1147 262 1150 269 1154 273C1157 277 1168 279 1168 279C1168 279 1165 285 1162 287C1158 289 1150 291 1150 291C1150 291 1155 306 1160 313C1164 317 1174 321 1174 321C1174 321 1172 326 1170 327C1166 328 1158 329 1158 329C1158 329 1160 334 1162 336C1166 340 1170 343 1176 344C1180 346 1191 344 1191 344C1191 344 1188 359 1188 359C1188 359 1207 369 1218 371C1229 374 1241 374 1253 374C1264 374 1275 371 1286 370C1289 370 1293 372 1293 372C1293 372 1287 379 1287 379C1287 379 1306 376 1316 377C1329 378 1342 381 1354 386C1365 391 1374 399 1383 407C1386 409 1388 414 1388 414C1388 414 1381 416 1381 416C1381 416 1398 429 1405 437C1413 445 1419 455 1424 465C1428 476 1430 487 1432 498C1432 499 1431 502 1431 502C1431 502 1426 498 1426 498C1426 498 1427 509 1429 514C1432 523 1438 531 1442 539C1447 552 1451 565 1454 578C1456 584 1456 596 1456 596C1456 596 1451 595 1451 595C1451 595 1455 616 1459 626C1461 635 1464 643 1468 651C1472 658 1482 671 1482 671C1482 671 1467 670 1467 670C1467 670 1491 709 1501 730C1502 731 1501 735 1501 735C1501 735 1496 732 1496 732C1496 732 1503 752 1504 763C1505 769 1503 776 1501 781C1498 791 1493 800 1487 808C1484 812 1480 815 1476 818C1474 819 1470 819 1470 819C1470 819 1474 807 1474 801C1474 795 1473 789 1471 784C1471 782 1469 780 1469 780C1469 780 1465 790 1465 790C1465 790 1450 758 1443 742C1441 736 1440 724 1440 724C1440 724 1437 731 1437 731C1437 731 1435 731 1435 730C1431 720 1428 709 1426 698C1425 689 1426 672 1426 672C1426 672 1422 679 1422 679C1422 679 1420 678 1420 678C1419 665 1418 652 1419 639C1420 625 1424 612 1425 598C1425 594 1424 587 1424 587C1424 587 1417 616 1417 616C1417 616 1414 612 1414 612C1414 612 1412 613 1412 613C1411 624 1409 635 1410 646C1412 667 1414 688 1420 708C1425 729 1439 747 1443 768C1446 782 1440 796 1440 810C1440 835 1442 859 1441 884C1441 895 1440 906 1436 916C1435 919 1430 920 1427 920C1418 921 1408 921 1399 920C1395 920 1387 916 1387 916C1387 916 1389 904 1392 900C1395 895 1402 894 1406 889C1409 887 1410 884 1410 880C1412 870 1414 860 1414 849C1414 832 1413 816 1411 799C1410 787 1407 775 1404 763C1402 752 1399 741 1394 731C1384 706 1371 682 1360 658C1355 645 1345 619 1345 619C1345 619 1342 632 1343 638C1344 653 1347 668 1351 682C1354 694 1358 706 1363 718C1369 731 1377 744 1382 758C1384 760 1383 764 1383 767C1378 805 1373 844 1365 882C1363 893 1359 903 1354 913C1352 916 1348 917 1344 918C1335 919 1325 919 1316 918C1312 918 1305 915 1305 915C1305 915 1308 903 1311 898C1312 895 1315 893 1318 891C1322 888 1329 889 1332 885C1337 878 1339 869 1340 861C1344 843 1347 825 1348 807C1349 791 1348 775 1344 759C1340 741 1335 724 1327 707C1314 682 1296 660 1282 635C1278 627 1276 619 1275 611C1273 602 1273 582 1273 582C1273 582 1268 587 1268 587C1268 587 1267 586 1267 585C1266 580 1265 574 1266 568C1268 554 1274 541 1275 527C1276 520 1275 513 1272 507C1269 502 1264 499 1258 497C1255 495 1250 496 1246 496C1242 496 1238 498 1234 499C1228 502 1223 505 1218 510C1207 519 1198 531 1187 541C1186 543 1182 545 1182 545C1182 545 1180 542 1180 542C1180 542 1173 546 1172 550C1171 552 1172 558 1172 558C1172 558 1156 556 1156 556C1156 556 1160 564 1160 569C1161 575 1162 581 1161 587C1161 589 1158 592 1158 592C1158 592 1150 583 1150 583C1150 583 1153 593 1153 598C1153 605 1153 612 1151 618C1150 624 1145 633 1145 633C1145 633 1142 625 1142 625C1142 625 1140 626 1140 626C1140 626 1131 672 1129 695C1127 720 1125 744 1126 769C1126 782 1132 796 1132 809C1132 820 1126 830 1125 841C1123 855 1125 870 1123 884C1122 895 1120 906 1117 916C1116 918 1112 919 1110 920C1102 921 1093 921 1085 921C1080 921 1074 920 1069 919C1068 918 1067 916 1067 915C1068 909 1070 902 1074 898C1078 893 1088 893 1091 887C1096 876 1098 862 1098 850C1099 789 1096 727 1094 666C1093 642 1092 619 1089 595C1089 592 1083 587 1083 587C1083 587 1078 685 1076 734C1076 746 1075 758 1076 770C1077 784 1082 799 1081 813C1080 824 1074 835 1072 846C1069 859 1071 873 1067 885C1064 897 1062 910 1053 917C1045 923 1032 919 1022 919C1017 919 1008 915 1008 915C1008 915 1007 911 1007 908C1009 904 1011 899 1015 896C1021 891 1031 891 1035 885C1041 877 1043 865 1044 855C1047 835 1048 814 1049 794C1050 766 1050 739 1048 711C1046 669 1041 628 1037 586C1037 583 1035 578 1035 578C1035 578 1028 577 1028 577C1028 577 1031 568 1031 563C1031 557 1031 551 1029 545C1026 534 1017 515 1017 515C1017 515 1015 515 1015 515C1015 515 1014 529 1014 529C1014 529 1003 515 1001 506C997 494 997 482 997 469C997 462 1001 448 1001 448C1001 448 989 467 989 467C989 467 985 459 984 454C982 449 982 444 982 439C983 431 984 423 987 415C992 403 1007 381 1007 381C1007 381 1004 380 1003 381C998 384 991 393 991 393C991 393 989 384 989 379C990 372 991 365 994 359C1000 348 1015 326 1015 326C1015 326 1012 325 1011 326C1007 329 1001 336 1001 336C1001 336 998 331 998 328C998 323 999 319 1001 315C1002 310 1006 306 1008 301C1008 299 1006 296 1006 296C1006 296 1016 289 1020 284C1023 281 1025 277 1026 273C1028 270 1028 262 1028 262C1028 262 1021 267 1021 267C1021 267 1019 262 1019 260C1021 250 1027 241 1028 231C1028 228 1026 224 1023 224C1009 224 995 231 981 232C974 233 967 231 960 229C953 226 945 223 941 217C934 209 931 199 929 189C928 186 931 183 934 181C951 173 969 169 986 162C989 160 993 159 995 156C999 149 1004 135 1004 135C1004 135 996 134 996 134C996 134 995 132 995 131C997 128 1000 124 1003 122C1012 118 1031 114 1031 114C1031 114 1027 110 1027 110C1027 110 1031 105 1034 104C1038 103 1042 104 1045 105C1049 105 1051 109 1055 109C1059 108 1066 101 1066 101Z', 'M1012 300Q1090 342 1157 300L1174 330Q1135 368 1090 372L1035 480L992 352Z']
	];
	const INPUT_TYPES = ['email', 'tel', 'url', 'number', 'date', 'time'];
	// Answers typed exactly as they are written: never corrected, capitalised, or left with a space at either end.
	const VERBATIM = ['email', 'url'];
	const honeypot = $derived(HONEYPOT[provider] ?? '_gotcha');
	const key = $derived(String(accessKey ?? '').trim());
	const netlifyName = $derived(String(formName ?? '').trim());
	const action = $derived(provider === 'web3forms' ? 'https://api.web3forms.com/submit' : provider === 'endpoint' ? endpointAction(endpoint) : undefined);
	const connected = $derived(provider === 'netlify' ? !!netlifyName : provider === 'web3forms' ? !!key : !!action);
	// Turnstile's site key, while the form sends to a service that can verify its token. The check itself, once it is there.
	const siteKey = $derived(connected && /^https:\/\//i.test(action ?? '') ? String(turnstileSiteKey ?? '').trim() : '');
	let check = $state();
	// Until the page is live a form with the check cannot send: the browser would post it without a token.
	const unchecked = $derived(!!siteKey && !live);
	// The key each answer is sent under. Two answers under one key reach the service as one field twice.
	// Netlify Forms keeps every answer to a group of checkboxes only under a list's name, which ends in [].
	const names = $derived((fields ?? []).map((field, i) => fieldName(field, i) + (provider === 'netlify' && field?.type === 'checkboxes' ? '[]' : '')));
	const ambiguous = $derived(new Set(names.map((name) => name.replace(/\[\]$/, ''))).size < names.length);
	// A required question with no choices could not be answered, and an optional one asks nothing.
	const unchoosable = $derived((fields ?? []).some((field) => ['choice', 'select', 'checkboxes'].includes(field?.type) && !choicesOf(field).length));
	const ready = $derived(connected && !ambiguous && !unchoosable);
	// A hidden field is sent with the answers and never shown.
	const isHidden = (field) => field?.type === 'hidden';

	// A frame drawn as an object of the trade puts the first single choice on the object itself, and the visitor's own
	// details (the name, telephone and email that end the form) in a part of their own.
	const isOwn = (i) => ['tel', 'email'].includes(fields[i]?.type) || names[i] === 'name';
	// Only a frame whose object can be sized or divided offers it for that.
	const sized = $derived(['board', 'control', 'rota', 'dogs', 'plan'].includes(variant_frame));
	// Kit answers carry stable IDs. Renaming, translating or moving an answer must not change which room,
	// frequency or size it illustrates. New lists can explicitly opt into the illustrated order.
	const ANSWERS = {
		drawing: ['type-extension', 'type-loft', 'type-kitchen', 'type-bathroom', 'type-refurb', 'type-other'],
		plan: ['garden-design', 'garden-patio', 'garden-lawn', 'garden-maintenance', 'garden-seasonal', 'garden-other'],
		rota: ['clean-once', 'clean-weekly', 'clean-fortnightly', 'clean-monthly', 'clean-other'],
		dogs: ['dog-small', 'dog-medium', 'dog-large', 'dog-unsure']
	};
	const guide = $derived(({ drawing: houseAnswers, plan: gardenAnswers, rota: rotaAnswers, dogs: dogAnswers })[variant_frame]);
	const keys = $derived(ANSWERS[variant_frame] ?? []);
	const mainChoice = $derived.by(() => {
		if (guide === 'kit') {
			const matched = fields?.findIndex((field) => field?.type === 'choice' && choicesOf(field).some((answer) => keys.includes(answer.id)));
			if (matched >= 0) return matched;
		}
		return (fields ?? []).findIndex((field) => field?.type === 'choice');
	});
	const illustrations = $derived(choicesOf(fields?.[mainChoice]).map((choice, index) => {
		const key = guide === 'order' ? keys[index] : guide === 'kit' ? choice.id : undefined;
		return keys.includes(key) ? key : undefined;
	}));
	// The leader lines on the house reach the right rooms only for the complete, original arrangement.
	const leaders = $derived(variant_frame === 'drawing' && illustrations.length === keys.length && keys.every((key, i) => illustrations[i] === key));
	const ownFrom = $derived.by(() => {
		let from = fields?.length ?? 0;
		while (from > 0 && isOwn(from - 1)) from--;
		return from;
	});
	const placeOf = (field, i) => [i === mainChoice && 'so-form__field--main', i >= ownFrom && 'so-form__field--own', i === ownFrom && 'so-form__field--own-first', field?.type === 'textarea' && 'so-form__field--long', names[i] === 'registration' && 'so-form__field--plate'];

	// Why the form cannot send yet, or how sending went.
	const notice = $derived(!connected ? text().formNotConnected : ambiguous ? text().formDuplicateNames : unchoosable ? text().formNoChoices : status === 'sending' ? text().formSendingStatus : status === 'sent' ? successMessage || text().formSent : '');
	const noticeKind = $derived(!ready ? 'setup' : status);

	// A file travels as one of the form's parts, which a form without one has no need of.
	const sendsFiles = $derived((fields ?? []).some((field) => field?.type === 'file'));
	// Where the visitor goes once their message is sent, or undefined to stay and read the sent message.
	const destination = $derived(destinationOf(redirect));
	// Without JavaScript the service answers the post itself. Netlify Forms shows the page of the site the form's action
	// names, and Web3Forms goes to a full HTTPS address it is given; the form never posts the answers anywhere else.
	const nativeAction = $derived(provider === 'netlify' && destination && !/^https?:/i.test(destination) ? sitePath(destination) : action);
	const nativeRedirect = $derived(provider === 'web3forms' ? fullAddress(redirect) : undefined);

	// A page of the site (through resolve(), so the site also works under a sub-path) or a web address. An email address,
	// a phone number or a place on this page is nowhere to go after sending.
	function destinationOf(link) {
		const address = typeof link?.href === 'string' ? link.href.trim() : '';
		if (address.startsWith('/') && !address.startsWith('//')) return resolve(address);
		try {
			const url = new URL(address);
			return (url.protocol === 'https:' || url.protocol === 'http:') && !!url.hostname ? url.href : undefined;
		} catch {
			return undefined;
		}
	}

	// The page after sending as a full HTTPS address, for Web3Forms: a web address as it is, or a page of the site at the
	// site's address (its Public URL, with any sub-path), which a site without one has none of. The link's own path, not
	// resolve()'s, so the sub-path comes from the address alone, in the editor's preview too.
	function fullAddress(link) {
		const address = typeof link?.href === 'string' ? link.href.trim() : '';
		const ofSite = address.startsWith('/') && !address.startsWith('//');
		try {
			const url = new URL(ofSite ? (siteAddress ? siteAddress.replace(/\/+$/, '') + address : '') : address);
			return url.protocol === 'https:' && !!url.hostname ? url.href : undefined;
		} catch {
			return undefined;
		}
	}

	// A page of the site as a path from its root, which resolve() may give relative to the page being rendered.
	function sitePath(address) {
		const url = new URL(address, page.url);
		return url.pathname + url.search + url.hash;
	}

	/**
	 * Tells the site's analytics that a message went (the published website's integrations listen on the document), by
	 * the form's name, never by an answer. A service may hand over its report as a promise: the page after sending waits
	 * for those a moment, so leaving does not cut a report off, and never longer.
	 */
	function count() {
		const reports = [];
		const detail = { form: netlifyName || 'contact', waitUntil: (report) => void reports.push(report) };
		// The prototype method, in case a form on the page is named "dispatchEvent" (the document's named forms outweigh it).
		EventTarget.prototype.dispatchEvent.call(document, new CustomEvent('siteorigin:form-submitted', { detail }));
		return reports.length ? Promise.race([Promise.allSettled(reports), new Promise((done) => setTimeout(done, 1000))]) : null;
	}

	// Takes the visitor to the page after sending, unless they have since moved on: to another page, or away and back to
	// this one.
	function leave(form, from) {
		if (destination && form.isConnected && location.href === from.href && visits === from.visits) location.assign(destination);
	}

	// Where an endpoint form sends: a form service's full HTTPS address, or one of the site's own API endpoints
	// (/api/contact), which a Node.js server runs, resolved against where the site is published.
	function endpointAction(value) {
		const address = String(value ?? '').trim();
		if (/^\/api(?:\/[A-Za-z0-9._~-]+)+\/?$/.test(address) && !address.split('/').some((part) => part === '.' || part === '..')) return resolve(address);
		try {
			const url = new URL(address);
			return url.protocol === 'https:' && !!url.hostname ? address : undefined;
		} catch {
			return undefined;
		}
	}

	function fieldName(field, i) {
		const slug = (
			String(field.name || field.label || '')
				.toLowerCase()
				.normalize('NFC')
				.match(/(?:[\p{L}\p{N}]\p{M}*|_)+/gu) ?? []
		).join('-');
		const name = slug || 'field-' + (i + 1);
		return RESERVED.includes(name) ? name + '-field' : name;
	}

	// The answers a single-choice field offers: each one's id, its label and the value it is sent as. The key keeps a
	// ticked radio button with its choice when the choices are reordered.
	function choicesOf(field) {
		const keys = new Set();
		return (Array.isArray(field?.options) ? field.options : [])
			.filter((choice) => choice && String(choice.label ?? '').trim())
			.map((choice, j) => {
				const id = String(choice.id ?? '');
				let key = id;
				for (let n = j; !key || keys.has(key); n++) key = '#' + n;
				keys.add(key);
				return { id, key, label: String(choice.label), value: String(choice.value || choice.label) };
			});
	}

	// The field's own control: its input, or the first radio button of its group, whose validity is the group's.
	const controlOf = (form, i) => form.querySelector('[data-field="' + i + '"]');
	// What the browser says is wrong with a field's answer, or '' when nothing is. Its words are in the browser's
	// language, which the page cannot read, so where they show they claim none and take their own direction.
	function problemOf(form, i) {
		const control = controlOf(form, i);
		// A group of checkboxes is answered by any one of them. The browser would require every box, so none is marked
		// required and the form checks the group, in the page's own words.
		if (fields?.[i]?.type === 'checkboxes') return fields[i].required && control && !control.closest('fieldset').querySelector(':checked') ? text().formChooseSome : '';
		// The browser takes spaces and line breaks for an answer. A required question does not, and says what the browser
		// says of an empty one: a copy of the control, emptied, has those words.
		if (control?.willValidate && control.required && ['text', 'tel', 'textarea'].includes(control.type) && control.value && !control.value.trim()) {
			const blank = control.cloneNode();
			blank.value = '';
			return blank.validationMessage;
		}
		return control && !control.validity.valid ? control.validationMessage : '';
	}
	// A date field's earliest and latest dates, and a number field's least and greatest numbers, as the browser's own
	// min and max, which it checks with JavaScript or without. A limit that is not a date or a number is left out, and so
	// is a fixed pair the wrong way round. An earliest date of "today" past the latest date leaves no date to choose,
	// which the visitor is told when they choose one.
	const limits = $derived((fields ?? []).map(limitsOf));
	function limitsOf(field) {
		const clean = (value) => String(value ?? '').trim();
		if (field?.type === 'date') {
			const earliest = clean(field.minDate);
			const latest = isDate(clean(field.maxDate)) ? clean(field.maxDate) : undefined;
			if (earliest.toLowerCase() === 'today') return { min: today, max: latest };
			const min = isDate(earliest) ? earliest : undefined;
			return min && latest && min > latest ? {} : { min, max: latest };
		}
		if (field?.type === 'number') {
			const number = (value) => (/^-?(?:\d+(?:\.\d+)?|\.\d+)(?:e[-+]?\d+)?$/i.test(clean(value)) && Number.isFinite(Number(clean(value))) ? clean(value) : undefined);
			const [min, max] = [number(field.minNumber), number(field.maxNumber)];
			return min !== undefined && max !== undefined && Number(min) > Number(max) ? {} : { min, max };
		}
		return {};
	}
	// The visitor's date as a date field writes it (2026-03-14), in their own time zone.
	function localDay() {
		const now = new Date();
		return [now.getFullYear(), now.getMonth() + 1, now.getDate()].map((n, k) => String(n).padStart(k ? 2 : 4, '0')).join('-');
	}

	// The line under a visible field's control that says what it takes ("Weekdays only"), or '' for none.
	const hintOf = (field) => (isHidden(field) ? '' : String(field?.hint ?? '').trim());
	// The first field a visitor fills in: while the form cannot send, it is described by the reason too.
	const firstShown = $derived((fields ?? []).findIndex((field) => !isHidden(field)));
	// The ids of what describes a field's control: why the form cannot send yet (first field only), its hint, then what
	// is wrong with it.
	const describedBy = (field, i) => [!ready && i === firstShown && uid + '-setup', hintOf(field) && uid + '-' + i + '-hint', problems[i] && uid + '-' + i + '-error'].filter(Boolean).join(' ') || undefined;

	// The sent or error message describes the last attempt; once the visitor edits again it no longer does. A field
	// that was wrong keeps saying what is wrong with it now, and loses its message as soon as its answer is right.
	function edited(i, event) {
		if (status === 'sent' || status === 'error') status = 'idle';
		if (!problems[i]) return;
		const problem = problemOf(event.currentTarget.form, i);
		if (problem) problems[i] = problem;
		else delete problems[i];
	}

	// A closed dropdown shows its answer on one line. An answer too long for it is written out in full under it, so the
	// visitor reads what they chose without opening it again; screen readers hear it from the dropdown itself.
	let chosen = $state({});
	// What sets the width of a line of text, copied from a dropdown to a hidden line of its answer to measure it.
	const TYPE = ['font-family', 'font-size', 'font-style', 'font-weight', 'font-stretch', 'font-variant', 'font-feature-settings', 'font-variation-settings', 'font-kerning', 'font-size-adjust', 'letter-spacing', 'word-spacing', 'text-transform', 'direction'];
	// Whether a choice's label is wider than the closed dropdown's room for it, in the dropdown's own type and language,
	// in layout pixels (a scaled form scales both alike). The browser keeps a few pixels of its own inside the padding,
	// and more for an arrow it draws itself (Safari's dropdowns, or forced colours), so a label within them of the edge
	// counts as cut short too. A dropdown the theme draws that grows with its answer (field-sizing: content) holds just
	// its answer, so only a label wider than that is cut short.
	function cutShort(select, label) {
		if (!select.getClientRects().length) return false;
		const style = getComputedStyle(select);
		const line = document.createElement('span');
		for (const name of TYPE) line.style.setProperty(name, style.getPropertyValue(name));
		line.style.cssText += '; position: absolute; inset-block-start: 0; inset-inline-start: 0; visibility: hidden; white-space: pre;';
		line.textContent = label;
		select.after(line);
		const width = line.offsetWidth;
		line.remove();
		const kept = style.appearance && style.appearance !== 'none' ? 36 : style.getPropertyValue('field-sizing') === 'content' ? -2 : 6;
		return width > select.clientWidth - parseFloat(style.paddingInlineStart) - parseFloat(style.paddingInlineEnd) - kept;
	}
	// Reads a dropdown's answer again whenever it may have changed or lost room: a choice, the form cleared, its choices
	// edited, a new width, a font arriving, and an answer given back by the draft keeper (which picks it with no event)
	// on Back or Forward or on arriving at the page again, which happens after afterNavigate and before the next frame.
	const readers = new Set();
	afterNavigate(() => readers.forEach((read) => read()));
	const readBack = (i) => (select) => {
		let frame = 0;
		let gone = false;
		const read = () => {
			if (gone) return;
			const option = select.selectedOptions[0];
			const label = option?.value ? option.label.trim() : '';
			const shown = label && cutShort(select, label) ? label : '';
			if (chosen[i] !== shown) chosen[i] = shown;
		};
		const later = () => {
			cancelAnimationFrame(frame);
			if (!gone) frame = requestAnimationFrame(read);
		};
		const sized = new ResizeObserver(later);
		const edits = new MutationObserver(later);
		const form = select.form;
		const fonts = document.fonts;
		sized.observe(select);
		edits.observe(select, { childList: true, subtree: true, characterData: true });
		select.addEventListener('change', read);
		form?.addEventListener('reset', later);
		window.addEventListener('pageshow', later);
		window.addEventListener('popstate', later);
		fonts?.addEventListener?.('loadingdone', later);
		fonts?.ready?.then(later);
		readers.add(later);
		later();
		return () => {
			gone = true;
			cancelAnimationFrame(frame);
			sized.disconnect();
			edits.disconnect();
			select.removeEventListener('change', read);
			form?.removeEventListener('reset', later);
			window.removeEventListener('pageshow', later);
			window.removeEventListener('popstate', later);
			fonts?.removeEventListener?.('loadingdone', later);
			readers.delete(later);
			delete chosen[i];
		};
	};

	// An email address pasted with a space at either end would fail the browser's check, so the field drops it when
	// the visitor moves on. Only the ends: the address's own case and characters are left as typed.
	function trimmed(i, event) {
		const input = event.currentTarget;
		if (input.value === input.value.trim()) return;
		input.value = input.value.trim();
		edited(i, event);
	}

	async function submit(event) {
		event.preventDefault();
		if (!ready || status === 'sending' || leaving) return;
		const form = event.currentTarget;
		// The visit the message is sent from: a reply that comes once the visitor has moved on never takes them elsewhere.
		const from = { href: location.href, visits };
		// A form left open past midnight: an earliest date of "today" moves on, and reaches the fields' own limits (a
		// focus may have moved it on in this same task without them), before the answers are checked.
		flushSync(() => (today = localDay()));
		// Every field's problem at once, then focus on the first, which reads its label and its problem.
		const found = {};
		(fields ?? []).forEach((_, i) => {
			const problem = problemOf(form, i);
			if (problem) found[i] = problem;
		});
		problems = found;
		const first = Object.keys(found)[0];
		if (first !== undefined) {
			if (status === 'sent' || status === 'error') status = 'idle';
			await tick();
			controlOf(form, first)?.focus();
			return;
		}
		// With Turnstile's check, nothing goes without a token of its own: the check says what is missing, and has focus.
		const token = siteKey ? check?.take() : '';
		if (siteKey && !token) {
			if (status === 'sent' || status === 'error') status = 'idle';
			await tick();
			check?.focus();
			return;
		}
		// The site's layout keeps the message as on its way from here until the reset, or draftsendfailed, says how it went.
		EventTarget.prototype.dispatchEvent.call(form, new Event('draftsendstart', { bubbles: true }));
		// The message as sent. The fields stay read-only until the reply, so the reset after a successful
		// send can never discard something the visitor typed in the meantime.
		const data = new FormData(form);
		// Bots fill in every field; people never see this one. Drop the message quietly.
		if (data.get(honeypot)) {
			HTMLFormElement.prototype.reset.call(form);
			status = 'sent';
			check?.renew();
			return;
		}
		if (provider === 'web3forms') {
			// Where Web3Forms sends a visitor without JavaScript; here the form goes there itself once it hears back.
			data.delete('redirect');
			// Web3Forms takes a question once: a group of checkboxes goes as its ticked answers on one line.
			(fields ?? []).forEach((field, i) => field?.type === 'checkboxes' && data.has(names[i]) && data.set(names[i], data.getAll(names[i]).join(', ')));
		}
		// A chooser nobody used still adds an unnamed, empty file. Leave it out, so a service whose plan takes no files
		// still takes the message; a chosen file keeps its name and goes, empty or not.
		const sent = new FormData();
		for (const [key, value] of data) if (typeof value === 'string' || value.name || value.size) sent.append(key, value);
		if (token) sent.set('cf-turnstile-response', token);
		const attached = [...sent.values()].some((value) => typeof value !== 'string');
		status = 'sending';
		try {
			const response =
				provider === 'netlify'
					? await fetch(
							location.pathname,
							// A file goes as one of the form's parts, with the boundary the browser gives them.
							attached ? { method: 'POST', body: sent } : { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(sent).toString() }
						)
					: await fetch(action, { method: 'POST', headers: { Accept: 'application/json' }, body: sent });
			if (!response.ok) throw new Error(String(response.status));
			// The prototype method, in case a field is named "reset".
			HTMLFormElement.prototype.reset.call(form);
			status = 'sent';
		} catch {
			status = 'error';
			// Heard by the site's layout even after the form has left the page. The prototype method, in case a field
			// is named "dispatchEvent".
			EventTarget.prototype.dispatchEvent.call(form, new Event('draftsendfailed'));
			return;
		} finally {
			// The service has used the token, however it answered.
			check?.renew();
		}
		// Only a message the service took: never a failed send, a refused one, or the honeypot's quiet drop above.
		const reported = count();
		if (reported && destination) {
			// The visitor is on their way to the page after sending: nothing else is sent meanwhile.
			const wait = (leaving = {});
			await reported;
			if (leaving === wait) leaving = null;
		}
		leave(form, from);
	}
</script>

{#snippet required(field)}{#if field.required}<span class="so-form__required" aria-hidden="true">*</span>{/if}{/snippet}

<!-- Read with its control. The browser's words claim no language; a group of checkboxes says what is missing in the
     page's own. -->
{#snippet fieldError(i)}{#if problems[i]}<p class="so-form__error" id={uid + '-' + i + '-error'}>{#if fields?.[i]?.type === 'checkboxes'}{problems[i]}{:else}<bdi lang="" dir="auto">{problems[i]}</bdi>{/if}</p>{/if}{/snippet}

<!-- What the field takes, under its control and read with it (describedBy). -->
{#snippet hint(field, i)}{#if hintOf(field)}<p class="so-form__hint" id={uid + '-' + i + '-hint'}>{hintOf(field)}</p>{/if}{/snippet}

<!-- A text field's own control. While a message sends, a text field is read-only; a dropdown or a file chooser, which
     cannot be, is disabled. A chosen file cannot be given back to a page, so it is no part of a kept draft. -->
{#snippet control(field, i)}
	{#if field.type === 'textarea'}
		<textarea
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			readonly={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			rows="5"
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
		></textarea>
	{:else if field.type === 'select'}
		<select
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			disabled={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			oninput={(event) => edited(i, event)}
			{@attach readBack(i)}
		>
			<!-- Empty, so a required question is not answered until a choice is picked; picked again, an optional one is cleared. -->
			<option value="">{field.placeholder || text().formChoose}</option>
			{#each choicesOf(field) as choice (choice.key)}
				<option value={choice.value} data-draft-choice={choice.id || undefined}>{choice.label}</option>
			{/each}
		</select>
		{#if chosen[i]}<span class="so-form__chosen" aria-hidden="true">{chosen[i]}</span>{/if}
	{:else if field.type === 'file'}
		<input
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			type="file"
			name={names[i]}
			data-field={i}
			accept={String(field.accept ?? '').trim() || undefined}
			required={field.required}
			disabled={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			oninput={(event) => edited(i, event)}
		/>
	{:else}
		<input
			class={['so-form__control', so_o?.field]}
			id={uid + '-' + i}
			type={INPUT_TYPES.includes(field.type) ? field.type : 'text'}
			name={names[i]}
			data-field={i}
			data-draft-field={field.id ?? i}
			required={field.required}
			readonly={status === 'sending'}
			aria-invalid={problems[i] ? 'true' : undefined}
			aria-describedby={describedBy(field, i)}
			autocomplete={AUTOCOMPLETE[field.type] ?? (names[i] === 'name' ? 'name' : undefined)}
			inputmode={field.type === 'number' ? 'decimal' : undefined}
			step={field.type === 'number' ? 'any' : undefined}
			min={limits[i]?.min}
			max={limits[i]?.max}
			onfocus={field.type === 'date' ? () => (today = localDay()) : undefined}
			spellcheck={VERBATIM.includes(field.type) ? 'false' : undefined}
			autocapitalize={VERBATIM.includes(field.type) ? 'none' : undefined}
			placeholder={field.placeholder || undefined}
			oninput={(event) => edited(i, event)}
			onblur={VERBATIM.includes(field.type) ? (event) => trimmed(i, event) : undefined}
		/>
	{/if}
{/snippet}

<!-- The sizes share a scale. An outlined dog stands for the unsure answer. The
     chosen one wears a neckerchief. -->
{#snippet dog(n)}
	{@const [left, width, top, body, scarf] = DOGS[n === 3 ? 1 : n]}
	<svg class={['so-form__dog', n === 3 && 'so-form__dog--unsure']} aria-hidden="true" viewBox={`${left} ${top} ${width} ${922 - top}`} style:--so-form-dog-width={width} style:--so-form-dog-height={922 - top}>
		<path class="so-form__dog-body" d={body} />
		<path class="so-form__dog-scarf" d={scarf} />
	</svg>
{/snippet}

<!-- A breaker for a choice: its lever goes up when the choice is made. -->
{#snippet breaker()}
	<!-- A rocker between its two screws: the raised half is the pale one. -->
	<svg class="so-form__breaker" aria-hidden="true" viewBox="0 0 168 96">
		<path fill="var(--breaker-edge)" d="M18 48A8 8 0 1 1 2 48A8 8 0 1 1 18 48ZM166 48A8 8 0 1 1 150 48A8 8 0 1 1 166 48Z" />
		<path stroke="var(--breaker-ink)" stroke-width="2.500" d="M5 52 15 44M153 44 163 52" />
		<path fill="var(--breaker-ink)" d="M56 0H112Q118 0 118 6V90Q118 96 112 96H56Q50 96 50 90V6Q50 0 56 0Z" />
		<g class="so-form__lever">
			<path fill="var(--breaker-low)" d="M56 3H112Q115 3 115 6V50H53V6Q53 3 56 3Z" />
			<path fill="var(--breaker-high)" d="M53 46H115V90Q115 93 112 93H56Q53 93 53 90Z" />
			<path fill="var(--breaker-edge)" d="M53 86H115V90Q115 93 112 93H56Q53 93 53 90Z" />
		</g>
	</svg>
{/snippet}

<!-- The highlighted room follows the answer even when the house has to sit above the choices. -->
{#snippet drawing()}
	<svg class="so-form__section" aria-hidden="true" viewBox="0 0 800 504" fill="none" stroke="currentColor" stroke-width="1.6">
		<defs>
			<pattern id={uid + '-earth'} width="12" height="12" patternUnits="userSpaceOnUse">
				<path d="M-1 13 13-1" stroke-width="1" opacity=".55" />
			</pattern>
			<pattern id={uid + '-cut'} width="5" height="5" patternUnits="userSpaceOnUse">
				<path d="M-1 6 6-1" stroke-width="1.5" />
			</pattern>
			<pattern id={uid + '-joists'} width="20" height="10" patternUnits="userSpaceOnUse" y="3">
				<path d="M0 0h5v10H0zM0 0l5 10M0 10 5 0" stroke-width="1" />
			</pattern>
		</defs>

		<!-- Washes go under the fittings so the line weights stay intact. -->
		<g stroke="none">
			<path fill="var(--drawing-loft, transparent)" d="M119 183 336 34 553 183Z" />
			<path fill="var(--drawing-bath, transparent)" d="M118 187h177v121H118z" />
			<path fill="var(--drawing-kitchen, transparent)" d="M118 313h211v120H118z" />
			<path fill="var(--drawing-extension, transparent)" d="M555 305 736 337V434H555Z" />
			<path fill="var(--drawing-house, transparent)" d="M295 187H555V434H329V308H295Z" />
		</g>

		<!-- Setting out, level marks, ground and strip footings. -->
		<g stroke-width="1" opacity=".65">
			<path stroke-dasharray="18 4 3 4" d="M336 4V466M118 137V475M554 135V475M735 307V475" />
			<path d="M93 182H48M102 307H48M102 432H48M60 171V446M118 470V492M554 470V492M735 470V492M106 483H747" />
			<path stroke-width="2.5" d="M54 188l12-12M54 313l12-12M54 438l12-12M112 489l12-12M548 489l12-12M729 489l12-12" />
			<path d="M563 182H618m-18-10 7 10 7-10zM563 307H618m-18-10 7 10 7-10z" />
		</g>
		<path d="M19 434H781" stroke-width="3" />
		<path fill={'url(#' + uid + '-earth)'} stroke="none" d="M19 436H781v14H19z" />
		<path fill={'url(#' + uid + '-cut)'} stroke-width="2" d="M112 434v22H98v12h40v-12h-14v-22M323 434v22h-14v12h40v-12h-14v-22M548 434v22h-14v12h40v-12h-14v-22M729 434v22h-14v12h40v-12h-14v-22" />
		<path d="M112 432H741v10H112z" stroke-width="2.5" fill={'url(#' + uid + '-cut)'} />

		<!-- Roof tiles, rafters, wall plates and a rooflight in the near slope. -->
		<path d="M440 97V44h34v77M436 44v-7h42v7zm8-7V23h9v14m8 0V23h9v14M440 55h34m-34 11h34m-34 11h34m-34 11h34M457 44v11m-8 0v11m17-11v11m-9 0v11m-8 0v11m17-11v11M457 88v12" />
		<path d="M80 192 336 18 592 192" stroke-width="3.5" />
		<path d="M84 199 336 28 588 199M93 202 336 37 579 202" stroke-width="2" />
		<path d="M82 195 336 23 590 195" stroke-width="6" stroke-dasharray="14 2" />
		<path d="M77 190v12h22M595 190v12h-22M332 33v39h8V33M280 76h112l12 8H268ZM328 22q8-14 16 0" stroke-width="2" />
		<path d="M184 121l74-50 13 19-74 50Z" fill="var(--drawing-paper)" stroke-width="2" />
		<path d="M190 122l67-45 5 7-67 45Zm9 12 66-45" />
		<path d="M126 177h29v6h-29zM517 177h29v6h-29zM221 116v66h-6v-62M451 116v66h6v-62M221 160l39-71m191 71-39-71" />
		<path d="M230 182v-27h41v27m-41-21h41m-21-6v27M469 181v-30h30m-30 9h42m-42 10h48" />

		<!-- Double leaves, cut floors and window reveals. -->
		<g stroke-width="3" fill={'url(#' + uid + '-cut)'}>
			<path d="M112 190v22h12v-22m-12 70v90h12v-90zm0 132v40h12v-40zM548 190v22h12v-22m-12 75v80h12v-80zm0 148v19h12v-19z" />
			<path d="M291 193v114h8V193zM325 318v114h8V318zM729 336v12h12v-12m-12 81v15h12v-15z" />
		</g>
		<path d="M118 182H554v11H118zM118 307H360v11H118zM481 307H554v11H481z" stroke-width="2.5" fill={'url(#' + uid + '-joists)'} />
		<path d="M360 307H432" stroke-width="2" />
		<path d="M111 212h15v4h-15zM111 256h15v4h-15zM116 216v40m4-40v40M111 350h15v4h-15zM111 388h15v4h-15zM116 354v34m4-34v34M546 212h15v4h-15zM546 261h15v4h-15zM552 216v45m4-45v45M732 348v69m6-69v69m-11 0h16m-16-69h16" />

		<!-- Loft desk and chair, lamp, and built-in storage. -->
		<path d="M279 148h111v4H279zm5 4v30m101-30v30m-96-30v30m91-30v30M295 143v-20h40v20h-40m20 0v5M366 148h14m-7 0-9-15 8-13-5-3-8 8 11 5" />
		<path d="M321 159h26v5h-26zm0 1-4-24h4l4 23m-1 5-3 18m23-18 3 18" />

		<!-- Bath, taps, wall-hung basin and mirror. Bed against the far wall, landing rail in front. -->
		<path d="M133 277h80v4h-80zm4 4 4 15q2 7 10 7h45q9 0 10-7l4-15m-63 22v4m51-4v4m-55-30v-12h10v4M232 269h46v4h-46zm3 4v29h40v-29m-40 10h40m-20-14v-9h7v4M240 216h30v36h-30zM245 242l14-19m-10 24 14-19" />
		<path d="M308 288h96v12h-96zm4 0v-6q0-5 6-5h80v11m0-30h6v30h-6zM312 300v7m87-7v7m-34-30q-3-8 7-8h19q5 0 5 8m-38 0v11M408 282h23v25h-23zm0 10h23m-12-10v-16m-10 0 5-13h10l5 13Z" />
		<path d="M439 303V193h7v103M318 214h46v38h-46zm4 4h38v30h-38zM322 244l13-17 9 11 6-7 10 13M367 287h-57m96 13h28" />

		<!-- Kitchen units and cooker, return stair and balustrade. -->
		<path d="M128 391h146v4H128zm3 4v34h140v-34m-99 0v34m32-34v34m35-34v34m-67-25h32m-32 12h32M239 404h32m-32 12h32M137 429v3m128-3v3M149 391v-13q0-7 6-7t6 7M205 389h32m-29 14h27v21h-27zM277 432v-99h40v99m-40-40h40m-34-17v13m0 8v10" stroke-width="2" />
		<path d="M140 332h62v30h-62zm31 0v30m-31-4h62m39-26h29v30h-29zM215 318v28l-9 9v4h32v-4l-9-9v-28m-23 37h32M131 414h41m-21-19v34m-6-30h3m6 0h3m25 0h10m-10 9h10m-10 12h10" />
		<path d="M338 432h12v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h10v-9h11v-8M354 432l127-114M350 423v-42l131-117h34v43m-165 78 131-117h34" stroke-width="2.2" />
		{#each Array(12) as _, n}
			<path d={`M${360+n*10} ${414-n*9}v-38`} />
		{/each}
		<path d="M481 307v-43m11 4v39m12-39v39M487 432v-93h47v93m-42 0v-88h37v88m-36-43h7" />

		<!-- Lean-to roof and glazing, pendant over the dining table. -->
		<path d="M560 295l193 34-2 13-191-34z" stroke-width="2.5" fill={'url(#' + uid + '-cut)'} />
		<path d="M560 300l192 34M753 329h6v14h-9M571 310v122m6-121v121m31-115v115m73-102v102m33-96v96M577 341h137" stroke-width="1" opacity=".6" />
		<path d="M599 396h95v4h-95zm6 4v32m83-32v32m-78-32v32m73-32v32M584 432v-46h3l2 24h22v4h-27m25 0 3 18m97 0v-46h-3l-2 24h-22v4h27m-25 0-3 18M646 324v36m-17 13 12-13h10l12 13zm13 0a4 4 0 0 0 8 0" stroke-width="2" />

		<!-- On phones the four specific jobs point in from above and below the section. -->
		<g class="so-form__callouts" stroke-width="2.5">
			<path d="M194 0V49L65 178V218L99 252H174M606 0V12H396L306 102M194 504V368M606 504V468L692 382V366" />
			<g fill="var(--drawing-mark)">
				<circle cx="306" cy="103" r="10" />
				<circle cx="174" cy="252" r="10" />
				<circle cx="194" cy="368" r="10" />
				<circle cx="692" cy="366" r="10" />
			</g>
		</g>
		<!-- The six leaders meet the centres of the three rows either side. -->
		<g class="so-form__leaders" stroke-width="1.5">
			<path d="M0 84H137L169 52H267L316 103M0 252H174M0 420H63L121 367H187M800 84H596L522 142M800 252H741L692 301V366M800 420H779V393" />
			<g fill="var(--drawing-mark)" stroke-width="2">
				<circle cx="316" cy="103" r="6" />
				<circle cx="174" cy="252" r="6" />
				<circle cx="187" cy="367" r="6" />
				<circle cx="522" cy="142" r="6" />
				<circle cx="692" cy="366" r="6" />
				<circle cx="779" cy="393" r="6" fill="var(--drawing-paper)" />
			</g>
		</g>
	</svg>
{/snippet}

<!-- The selected answer picks out the relevant part of the garden. -->
{#snippet plan()}
	<svg class="so-form__plan" aria-hidden="true" viewBox="0 0 940 558" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
		<defs>
			<pattern id={uid + '-joint'} width="7" height="7" patternUnits="userSpaceOnUse">
				<path d="M-1 8 8-1" />
			</pattern>
			<pattern id={uid + '-slabs'} width="104" height="78" patternUnits="userSpaceOnUse" x="68" y="132">
				<path d="M0 0H104V78H0Z" fill="var(--stone)" stroke="none" />
				<path d="M39 0h39v26H39zM0 26h26v26H0zM52 52h52v26H52z" fill="currentColor" opacity=".07" stroke="none" />
				<path d="M0 0H104M0 26H104M0 52H104M0 78H104M0 0V78M104 0V78M39 0V26M78 0V26M26 26V52M65 26V52M52 52V78" stroke-width="1" opacity=".7" />
			</pattern>
			<pattern id={uid + '-gravel'} width="29" height="23" patternUnits="userSpaceOnUse">
				<path d="M1 5h1m6 9h2m7-12h1m-1 18h1m6-8h1" stroke-linecap="round" opacity=".55" />
			</pattern>
			<pattern id={uid + '-mown'} width="56" height="28" patternUnits="userSpaceOnUse">
				<path d="M0 0H28V28H0Z" fill="currentColor" stroke="none" opacity="var(--stripe, .085)" />
			</pattern>
			<pattern id={uid + '-clip'} width="26" height="24" patternUnits="userSpaceOnUse">
				<path d="M1 8l5-5m-3 9 7-7m4 5 3-3m-8 16 6-6m1 4 8-8m-4-9 3-3M0 20l4-4" opacity=".55" stroke-width="1.2" />
			</pattern>
			<path id={uid + '-hedge'} d="M68 28H910V282H880V58H68ZM68 505H910V342H880V475H68Z" />
			<path id={uid + '-turf'} d="M294 212C345 212 368 106 490 106C580 106 594 157 695 157C771 157 791 256 707 301C593 362 552 308 455 337C378 360 349 346 294 334Z" />
			<path id={uid + '-walk'} d="M276 334H294C349 346 378 360 455 337C552 308 593 362 707 301Q759 271 905 284V340Q789 328 730 354C627 404 560 370 470 392C362 421 318 390 276 390Z" />

			<!-- Plant symbols are drawn at a radius of twenty. The cross is the planting centre. -->
			<path id={uid + '-centre'} d="M-5 0H5M0-5V5" stroke-width="1.8" />
			<g id={uid + '-box'}>
				<circle r="20" fill="var(--shrub)" />
				<path d="M-17 3A17 17 0 0 1 8-15M17-1A17 17 0 0 1-7 15" stroke-width="1" />
				<use href={'#' + uid + '-centre'} />
			</g>
			<g id={uid + '-grass'}>
				<circle r="20" fill="var(--tuft)" stroke-dasharray="2 3" stroke-width="1" />
				{#each [0,55,120,176,246,295] as a}
					<path transform={`rotate(${a})`} d="M0-3Q-2-11 4-21M-1-5Q-4-14-8-15M2-6 8-12" stroke-width="1.2" />
				{/each}
				<circle r="2" fill="currentColor" />
			</g>
			<g id={uid + '-bloom'}>
				<circle r="19" fill="var(--flower)" />
				<circle r="13" stroke-width="4" stroke-dasharray="2 5" />
				<use href={'#' + uid + '-centre'} />
			</g>
			<g id={uid + '-shrub'}>
				<path d="M-16-8Q-21-16-11-16Q-5-24 0-18Q5-23 10-16Q19-17 18-8Q23-5 18 1Q23 7 15 11Q15 19 6 17Q0 24-6 17Q-14 20-15 12Q-23 11-18 3Q-24-4-16-8Z" fill="var(--leaf)" />
				<circle r="13" stroke-dasharray="1 3" />
				<use href={'#' + uid + '-centre'} />
			</g>

			<!-- Irregular drip line, shadow on the far side, then the scaffold branches and finer twigs. -->
			<path id={uid + '-crown'} d="M-94 1Q-101-12-92-21Q-99-33-86-39Q-87-56-69-59Q-69-77-54-76Q-49-93-31-86Q-23-102-8-93Q6-101 17-92Q31-99 42-83Q60-84 63-72Q79-72 79-54Q94-51 90-35Q104-24 95-8Q103 0 94 16Q101 31 87 38Q91 52 75 56Q74 71 61 70Q54 89 37 83Q29 99 15 91Q4 103-9 95Q-25 101-34 89Q-52 95-57 77Q-74 76-75 60Q-92 58-86 41Q-101 36-91 19Q-103 14-94 1Z" />
			<g id={uid + '-tree'}>
				<use href={'#' + uid + '-crown'} fill="var(--canopy)" fill-opacity=".9" stroke-width="2.3" />
				<path d="M-94 1Q-85-13-74-12Q-72-29-60-26M-69-59Q-50-64-49-53M-31-86Q-27-69-12-71M42-83Q31-70 41-57M79-54Q64-55 61-42M94 16Q87 7 74 19M75 56Q59 48 56 64M15 91Q21 75 7 68M-34 89Q-42 75-29 65M-75 60Q-55 57-60 40" opacity=".65" />
				<circle r="88" stroke-dasharray="12 5 2 5" opacity=".6" />
				<path fill="currentColor" stroke-width=".8" d="M0 0-12-22-8-39-24-57-6-41-1-69-8-22 2-5 23-24 26-45 48-68 29-44 26-22 10-7 42-16 68-13 44-13 22-5 2 2 22 25 54 31 73 49 53 33 24 29 35 60 19 28 1 6-15 32-14 54-21 74-17 54-19 29-5 5-32 14-52 39-35 14-60 19-33 11-6 1-36-11-60-36-37-15Z" />
				<path d="M-11-22-30-27-46-52M-31-27-40-26M-16-48-34-55-44-69M-4-57-13-76M-1-65 10-79M1-4 11-39 5-54M9-33 20-50 15-67M27-39 35-55 32-77M38-57 50-57M26-23 58-44 62-57M44-35 67-35 77-30M60-14 78-24M34-11 54 5 78 7M55 5 72-4M14 17 35 17 45 7M35 17 47 24M52 32 60 22 79 23M30 46 52 55 61 63M43 52 46 70M3 7 6 46-2 66 0 82M5 43 21 59 19 79M-18 30-35 49-41 71M-27 40-24 59M-36 51-56 58M-48 34-64 40-73 51M-58 18-68 30M-50 16-73 10-81 14M-17-4-49-2-65-11-79-8M-42-18-68-23-80-35M-55-32-65-54" stroke-width="1.25" />
				<circle r="6" fill="var(--paper)" stroke-width="2.5" />
				<circle r="2" fill="currentColor" />
			</g>
			<g id={uid + '-fall'}>
				<path d="M0 0Q-8-6 1-14Q8-4 0 0Z" fill="var(--autumn)" />
				<path d="M0 4V-8" />
			</g>
		</defs>

		<!-- Boundary, clipped sides and the gate opening. -->
		<path d="M52 28H910V505H52Z" fill="var(--paper)" stroke="none" />
		<use href={'#' + uid + '-hedge'} fill="var(--hedge)" stroke-width="2.5" />
		<use href={'#' + uid + '-hedge'} fill={'url(#' + uid + '-clip)'} />
		<path d="M68 52H886V282M68 499H904V342" stroke-width="3" opacity=".4" />
		<use href={'#' + uid + '-walk'} fill="var(--path)" />
		<use href={'#' + uid + '-walk'} fill={'url(#' + uid + '-gravel)'} />
		<path d="M901 284H847V288H901ZM897 276h9v8h-9zM897 340h9v9h-9z" stroke-width="2" fill="var(--paper)" />
		<path d="M847 286A54 54 0 0 0 901 340" stroke-dasharray="4 3" />

		<use href={'#' + uid + '-turf'} fill="var(--lawn)" stroke="var(--edge)" stroke-width="10" />
		<use href={'#' + uid + '-turf'} fill={'url(#' + uid + '-mown)'} stroke-width="2" />

		<!-- Terrace, low retaining wall with a break for the steps, and a table for four. -->
		<path d="M68 132H276V390H68Z" fill={'url(#' + uid + '-slabs)'} stroke-width="2.5" />
		<path d="M68 132V120H288V219H276V132ZM276 334V291H288V334ZM68 390H276V402H68Z" fill="var(--wall)" stroke-width="2.5" />
		<path d="M68 126H282V219M282 291V334M68 396H276" stroke-dasharray="1 11" stroke-width="11" />
		<path d="M276 219H298V291H276M283 219V291M291 219V291" stroke-width="2" fill="var(--stone)" />
		<g transform="translate(182 228) rotate(-22)" stroke-width="2">
			<circle r="34" fill="var(--paper)" />
			<circle r="30" />
			<circle r="3" />
			{#each [0,90,180,270] as a}
				<g transform={`rotate(${a})`}>
					<path d="M-13-37V-58Q0-63 13-58V-37Z" fill="var(--paper)" />
					<path d="M-16-60Q0-68 16-60M-12-44H12M-12-49H12M-12-54H12" />
				</g>
			{/each}
		</g>
		<!-- Cut house wall with windows and double doors opening onto the slabs. -->
		<path d="M22 28H68V161H52V44H22ZM52 229H68V268H52ZM52 360H68V430H52ZM52 470H68V505H22V489H52Z" fill={'url(#' + uid + '-joint)'} stroke-width="3.5" />
		<path d="M57 161V229M63 161V229M57 430V470M63 430V470M50 166H70M50 224H70M50 435H70M50 465H70M64 268V360" stroke-width="2" />
		<path d="M68 268H114V271H68ZM68 360H114V357H68Z" stroke-width="2.5" fill="var(--paper)" />
		<path d="M114 268A46 46 0 0 1 68 314A46 46 0 0 1 114 360" />

		<!-- Drifts along the two borders, each plant set out by centre and spread. -->
		{#each [
			['box', [[89,84,22],[123,82,20],[186,91,27],[230,81,24],[269,94,28],[305,113,27],[315,158,32],
				[397,93,21],[428,81,18],[580,89,28],[618,88,28],[652,96,30],[688,100,26],
				[842,98,34],[848,151,27],[857,197,22],[844,238,30],
				[103,439,32],[158,441,30],[207,440,32],[340,447,23],[384,448,24],[570,442,29],[612,430,30],[658,431,25]]],
			['shrub', [[101,108,16],[152,94,25],[213,106,15],[247,110,14],[299,75,15],[339,85,24],[362,111,23],[340,139,16],
				[463,82,20],[495,78,21],[527,81,22],[554,95,18],[603,116,17],[639,132,18],[666,133,16],[714,125,27],
				[792,87,24],[811,185,25],[789,220,24],[809,251,21],[774,272,24],
				[85,466,13],[133,464,15],[184,464,13],[238,458,16],[307,437,20],[363,444,18],[436,405,10],[457,407,14],[488,405,16],[516,401,16],[541,402,13],[565,403,14],[434,450,26],
				[473,451,25],[518,444,29],[551,459,15],[634,458,17],[694,419,26],[706,454,20],[735,445,16]]],
			['grass', [[130,106,13],[288,116,17],[304,196,15],[329,181,17],[351,158,18],[375,76,17],[393,122,18],[421,111,17],
				[562,118,11],[580,123,15],[619,132,18],[689,136,16],[739,140,21],[765,162,20],[787,184,14],
				[854,270,14],[814,277,14],[769,298,12],[752,284,15],[718,307,18],
				[192,418,16],[225,420,18],[259,422,19],[289,413,20],[317,411,12],[348,424,17],[407,443,22],[592,455,20],[687,454,18],[732,414,18]]],
			['bloom', [[248,76,10],[316,89,10],[339,110,11],[372,137,10],[380,120,10],[398,103,10],[408,91,9],[443,97,8],[458,99,8],
				[523,100,9],[539,104,10],[549,113,10],[598,134,10],[610,145,8],[664,148,9],[705,147,9],
				[798,158,10],[813,137,10],[820,155,10],[826,181,12],[829,203,11],[813,220,10],[825,232,9],[793,245,10],
				[118,414,10],[135,418,11],[150,414,10],[166,414,11],[323,459,10],[369,426,10],[398,428,9],[362,411,9],[378,412,10],[396,412,9],[413,413,10],[442,418,9],[459,432,9],[478,429,10],[492,422,10],[540,420,11],[555,416,10],[579,411,9],[596,404,9],[662,461,10],[674,445,10]]]
		] as [kind, plants]}
			{#each plants as [x, y, radius]}
				<use href={'#' + uid + '-' + kind} transform={`translate(${x} ${y}) scale(${radius / 20})`} />
			{/each}
		{/each}

		<!-- Two timber compost bays, with a barrow's width of gravel in front. -->
		<path d="M754 362H877V472H754Z" fill={'url(#' + uid + '-gravel)'} stroke="none" />
		<path d="M758 407H870V464H758Z" fill="var(--compost)" stroke-width="3" />
		<path d="M763 412H811V459H763ZM817 412H865V459H817Z" fill={'url(#' + uid + '-clip)'} />
		<path d="M820 420H862M820 428H862M820 436H862M820 444H862M820 452H862" stroke-width="2.5" />
		{#each [[164,90,.78,32],[258,428,.86,100],[756,132,1.22,0],[660,423,.64,64]] as [x,y,size,angle]}
			<use href={'#' + uid + '-crown'} transform={`translate(${x + 12 * size} ${y + 16 * size}) scale(${size}) rotate(${angle})`} stroke="none" fill="currentColor" opacity=".16" class="so-form__shade" />
			<use href={'#' + uid + '-tree'} transform={`translate(${x} ${y}) scale(${size}) rotate(${angle})`} />
		{/each}
		{#each [[621,302,40],[610,327,-60],[588,348,74],[624,343,-23],[568,380,40],[701,345,67],[744,368,-65],[774,391,125],[780,431,20],[799,446,-40],[796,423,118],[776,447,-90],[728,240,35],[696,252,-60],[643,221,115],[359,335,37],[388,352,-40],[383,395,53]] as [x,y,angle]}
			<use href={'#' + uid + '-fall'} transform={`translate(${x} ${y}) rotate(${angle})`} />
		{/each}

		<!-- North and graphic scale. One metre on the ground is fifty drawing units. -->
		<g transform="translate(24 105)">
			<path d="M-5-36V-51L5-36V-51M0-27V26M-15 0H15" stroke-width="2" />
			<circle r="12" />
			<path d="M0-26 9 12 0 6-9 12Z" fill="var(--paper)" />
			<path d="M0-26V6L-9 12Z" fill="currentColor" />
		</g>
		<g transform="translate(650 526)">
			<path d="M0 0H250V6H0Z" />
			<path d="M0 0H50V6H0ZM100 0H150V6H100ZM200 0H250V6H200Z" fill="currentColor" />
			<g class="so-form__scale" fill="currentColor" stroke="none" text-anchor="middle" direction="ltr">
				<text y="24">0</text>
				<text x="50" y="24">1</text>
				<text x="100" y="24">2</text>
				<text x="250" y="24">5 m</text>
			</g>
		</g>
	</svg>
{/snippet}

<!-- Live regions stay in the page, outside the busy form, so their changes are announced: why the form cannot send
     yet or how sending goes, and an error. Empty, they show nothing. They stand under the button they are about; while
     the form cannot send, its first field is described by the reason too, so a screen reader hears it before filling
     anything in. -->
{#snippet messages()}
	<div class="so-form__messages">
		<p class={['so-form__status', `so-form__status--${noticeKind}`]} id={!ready ? uid + '-setup' : undefined} role="status">{notice}</p>
		<!-- While the form cannot send, another way to reach the business, when the page gives one (the call card). -->
		{#if !ready && has(fallbackLabel) && has(fallbackLink?.href)}<SoLink data-so-text={so_text?.('fallbackLabel')} link={fallbackLink} appearance="plain" class="so-form__fallback">{fallbackLabel}</SoLink>{/if}
		<p class="so-form__status so-form__status--error" role="alert">{#if status === 'error'}{errorMessage || text().formFailed}{/if}</p>
	</div>
{/snippet}

<section class={['so-form', 'so-section', `so-form--tone-${variant_tone}`, `so-form--frame-${variant_frame}`, so_o?.root, className]} id={so_id} data-appear={so_appear} data-appear-stagger={so_stagger}>
	<div class={['so-form__inner', so_o?.container]}>
		{#if has(eyebrow) || has(heading) || has(lead)}
		<div class={['so-form__intro', so_o?.intro]}>
		{#if has(eyebrow)}<p data-so-text={so_text?.('eyebrow')} class={['so-form__eyebrow', so_o?.eyebrow]}>{eyebrow}</p>{/if}
		<!-- A literal tag for each heading level, as the assistant's code check requires of a copy of the form; it names the form. -->
		{#if has(heading)}
			{#if headingLevel === 'h1'}<h1 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h1>
			{:else if headingLevel === 'h3'}<h3 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h3>
			{:else if headingLevel === 'h4'}<h4 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h4>
			{:else if headingLevel === 'h5'}<h5 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h5>
			{:else if headingLevel === 'h6'}<h6 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h6>
			{:else}<h2 data-so-text={so_text?.('heading')} class={['so-form__heading', so_o?.heading]} id={uid + '-heading'}>{heading}</h2>
			{/if}
		{/if}
		{#if has(lead)}<p data-so-text={so_text?.('lead')} class={['so-form__lead', so_o?.lead]}>{lead}</p>{/if}
		</div>
		{/if}
		<div class={['so-form__body', so_o?.body]}>
		{#if !ready}{@render messages()}{/if}
		<form
			class={['so-form__form', so_o?.form]}
			method="POST"
			action={nativeAction}
			enctype={sendsFiles ? 'multipart/form-data' : undefined}
			data-project-endpoint={provider === 'endpoint' && action && !/^https:/i.test(action) ? '' : undefined}
			name={provider === 'netlify' ? netlifyName : undefined}
			data-netlify={provider === 'netlify' ? 'true' : undefined}
			netlify-honeypot={provider === 'netlify' ? honeypot : undefined}
			aria-labelledby={has(heading) ? uid + '-heading' : undefined}
			aria-busy={status === 'sending'}
			novalidate={live || undefined}
			data-keep-draft
			ondraftsendstate={(event) => (status = event.detail === 'sending' ? 'sending' : 'idle')}
			onsubmit={submit}
		>
			{#if provider === 'netlify'}<input type="hidden" name="form-name" value={netlifyName} />{/if}
			{#if provider === 'web3forms'}<input type="hidden" name="access_key" value={key} />{/if}
			{#if nativeRedirect}<input type="hidden" name="redirect" value={nativeRedirect} />{/if}
			{#each fields as field, i (field.id)}
				{#if field.type === 'choice' || field.type === 'checkboxes'}
					<!-- Radio buttons are a radio group, so it can say its answer is missing; a group of checkboxes is a group by
					     its legend. Disabled while a message sends: its answers were already taken. Only a radio button says the
					     group is required: a required checkbox would have to be ticked itself. -->
					<fieldset class={['so-form__field', 'so-form__choices', placeOf(field, i), leaders && i === mainChoice && 'so-form__field--leaders', sized && i === mainChoice && so_o?.object]} style:--so-form-count={choicesOf(field).length} role={field.type === 'choice' ? 'radiogroup' : undefined} aria-required={field.type === 'choice' && field.required ? 'true' : undefined} aria-invalid={problems[i] ? 'true' : undefined} disabled={status === 'sending'}>
						<legend class={['so-form__label', so_o?.label]}>{field.label}{@render required(field)}</legend>
						{#if variant_frame === 'drawing' && i === mainChoice}{@render drawing()}{/if}
						{#if variant_frame === 'plan' && i === mainChoice}{@render plan()}{/if}
						{#each choicesOf(field) as choice, j (choice.key)}
							{@const illustration = i === mainChoice ? illustrations[j] : undefined}
							<label class="so-form__option" data-illustration={illustration}>
								<input
									class="so-form__toggle"
									type={field.type === 'choice' ? 'radio' : 'checkbox'}
									name={names[i]}
									value={choice.value}
									data-field={j === 0 ? i : undefined}
									data-draft-field={field.id ?? i}
									data-draft-choice={choice.id || undefined}
									required={field.type === 'choice' && field.required}
									aria-describedby={describedBy(field, i)}
									oninput={(event) => edited(i, event)}
								/>
								<span class={['so-form__box', field.type === 'choice' ? 'so-form__box--radio' : 'so-form__box--check']} aria-hidden="true"></span>
								<span class={['so-form__option-text', so_o?.label]}>{choice.label}</span>
								{#if variant_frame === 'board' && field.type === 'choice'}{@render breaker()}{/if}
								{#if variant_frame === 'dogs' && illustration}{@render dog(keys.indexOf(illustration))}{/if}
							</label>
						{/each}
						{@render hint(field, i)}
						{@render fieldError(i)}
					</fieldset>
				{:else if isHidden(field)}
					<!-- Never shown: its value, else the page it is sent from, as the router has it now. -->
					<input type="hidden" name={names[i]} value={String(field.value ?? '').trim() || page.url.pathname} />
				{:else if field.type === 'checkbox'}
					<div class={['so-form__field', placeOf(field, i)]}>
						<label class="so-form__option">
							<input
								class="so-form__toggle"
								id={uid + '-' + i}
								type="checkbox"
								name={names[i]}
								value="yes"
								data-field={i}
								data-draft-field={field.id ?? i}
								required={field.required}
								disabled={status === 'sending'}
								aria-invalid={problems[i] ? 'true' : undefined}
								aria-describedby={describedBy(field, i)}
								oninput={(event) => edited(i, event)}
							/>
							<span class="so-form__box so-form__box--check" aria-hidden="true"></span>
							<span class={['so-form__option-text', so_o?.label]}>{field.label}{@render required(field)}</span>
						</label>
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{:else}
					<div class={['so-form__field', placeOf(field, i)]}>
						<label class={['so-form__label', so_o?.label]} for={uid + '-' + i}>{field.label}{@render required(field)}</label>
						{@render control(field, i)}
						{@render hint(field, i)}
						{@render fieldError(i)}
					</div>
				{/if}
			{/each}
			<!-- The spam trap: hidden from people and their screen readers, filled in by bots. Web3Forms' is a checkbox, which
			     is only sent when ticked. -->
			<div class="so-form__trap so-visually-hidden" aria-hidden="true">
				{#if provider === 'web3forms'}
					<input type="checkbox" name={honeypot} tabindex="-1" autocomplete="off" />
				{:else}
					<label>{text().formHoneypot} <input type="text" name={honeypot} tabindex="-1" autocomplete="off" /></label>
				{/if}
			</div>
			{#if has(privacyNotice)}<SoRichText data-so-text={so_text?.('privacyNotice')} value={privacyNotice} class="so-form__privacy" />{/if}
			{#if siteKey}<SoTurnstile bind:this={check} {siteKey} />{/if}
			<!-- While a message sends the button keeps its focus and says so; it cannot send again until the reply. -->
			<div class="so-form__actions">
				<button class={['so-btn', 'so-btn--primary', 'so-form__send', so_o?.submit]} type="submit" disabled={!ready || unchecked} aria-disabled={status === 'sending' ? 'true' : undefined}>
					{status === 'sending' ? text().formSending : submitLabel || text().formSubmit}
				</button>
			</div>
		</form>
		{#if ready}{@render messages()}{/if}
		</div>
	</div>
</section>

<style>
	/*
	 * Purlin's contact form: squared fields with edges a control needs (3:1 against the field and the ground), labels above,
	 * the hint and the error under the control. Heading and lead at the start edge beside the form from 1024 px. Not
	 * connected, the button is quiet and the form says so in plain words before the first field: it never simulates a send.
	 *
	 * The request sheet (frame sheet) is the same form on one squared panel, like a job sheet on a clipboard: a brand
	 * tab on its top edge, the heading over a hairline, then the questions closer together, the button last. It is what
	 * a request page puts beside the call card.
	 */
	:where(.so-form--tone-default) { background-color: var(--so-color-background); color: var(--so-color-text); }
	:where(.so-form--tone-muted) { background-color: var(--so-color-surface-alt); color: var(--so-color-text); }
	:where(.so-form--tone-inverse) { background-color: var(--so-color-inverse); color: var(--so-color-on-inverse); }

	/* The colours the controls are drawn in. A field's edge is a control's edge, not a hairline: at least 3:1 against
	   the field and the ground under it (WCAG 1.4.11). */
	:where(.so-form) {
		--so-form-ink: var(--so-color-text);
		--so-form-muted: var(--so-color-muted);
		--so-form-field: var(--so-color-surface);
		--so-form-edge: color-mix(in srgb, var(--so-color-text) 62%, var(--so-color-surface));
		--so-form-edge-hover: var(--so-color-text);
		--so-form-raised: color-mix(in srgb, var(--so-color-text) 6%, var(--so-color-surface));
		--so-form-tick: var(--so-color-brand);
		--so-form-on-tick: var(--so-color-on-brand);
		--so-form-error: var(--so-color-error);
		--so-form-rule: var(--so-color-border);
	}
	.so-form {
		align-content: center;
		container-type: inline-size; padding-block: var(--so-space-section); }
	:where(.so-form--tone-inverse) {
		--so-form-ink: var(--so-color-on-inverse);
		--so-form-muted: color-mix(in srgb, var(--so-color-on-inverse) 80%, var(--so-color-inverse));
		--so-form-field: color-mix(in srgb, var(--so-color-on-inverse) 8%, var(--so-color-inverse));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-inverse) 62%, var(--so-color-inverse));
		--so-form-edge-hover: var(--so-color-on-inverse);
		--so-form-raised: color-mix(in srgb, var(--so-color-on-inverse) 14%, var(--so-color-inverse));
		--so-form-tick: var(--so-color-on-inverse);
		--so-form-on-tick: var(--so-color-inverse);
		--so-form-error: var(--so-color-error-on-inverse);
		--so-form-rule: color-mix(in srgb, currentColor 26%, transparent);
		color-scheme: dark;
	}

	/* On the sign's ground the sheet keeps the light panel; an open form takes the sign's ink for its words and edges. */
	:where(.so-form--tone-brand) { background-color: var(--so-color-sign, var(--so-color-brand)); color: var(--so-color-on-sign, var(--so-color-on-brand)); }
	:where(.so-form--tone-brand:is(.so-form--frame-sheet, .so-form--frame-ticket)) .so-form__inner { color: var(--so-color-text); --so-surface-ink: initial; --so-surface-ink-text: initial; --so-surface-ink-hover: initial; --so-surface-ink-secondary: initial; --so-surface-ink-secondary-edge: initial; }
	:where(.so-form--tone-brand:not(.so-form--frame-sheet, .so-form--frame-ticket)) {
		--so-surface-ink: var(--so-color-sign-action, var(--so-color-on-brand));
		--so-surface-ink-text: var(--so-color-on-sign-action, var(--so-color-brand-strong));
		--so-surface-ink-hover: color-mix(in srgb, var(--so-surface-ink) 88%, var(--so-surface-ink-text));
		--so-surface-ink-secondary: currentColor;
		--so-surface-ink-secondary-edge: color-mix(in srgb, currentColor 72%, transparent);
		--so-eyebrow-mark: var(--so-color-sign-mark, var(--so-color-accent));
		--so-form-ink: var(--so-color-on-sign, var(--so-color-on-brand));
		--so-form-muted: color-mix(in srgb, currentColor 88%, transparent);
		--so-form-field: color-mix(in srgb, var(--so-color-on-sign, var(--so-color-on-brand)) 8%, var(--so-color-sign, var(--so-color-brand)));
		--so-form-edge: color-mix(in srgb, var(--so-color-on-sign, var(--so-color-on-brand)) 72%, var(--so-color-sign, var(--so-color-brand)));
		--so-form-edge-hover: currentColor;
		--so-form-raised: color-mix(in srgb, var(--so-color-on-sign, var(--so-color-on-brand)) 14%, var(--so-color-sign, var(--so-color-brand)));
		--so-form-tick: var(--so-color-on-sign, var(--so-color-on-brand));
		--so-form-on-tick: var(--so-color-sign, var(--so-color-brand));
		--so-form-error: currentColor;
		--so-form-rule: color-mix(in srgb, currentColor 30%, transparent);
	}

	.so-form__inner {
		--form-split: 5;
		display: grid;
		gap: var(--so-space-xl);
		max-width: calc(var(--so-container-content) + 2 * var(--so-container-gutter));
		margin-inline: auto;
		padding-inline: var(--so-container-gutter);
	}
	.so-form__intro { display: grid; align-content: start; gap: var(--so-space-sm); min-width: 0; max-width: 36rem; }
	.so-form__eyebrow {
		display: flex;
		align-items: center;
		gap: var(--so-space-xs);
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-weight: var(--so-text-eyebrow-weight);
		line-height: var(--so-text-eyebrow-line-height);
		letter-spacing: var(--so-text-eyebrow-tracking);
		font-stretch: var(--so-container-label-lettering, normal);
		text-transform: var(--so-text-eyebrow-transform);
		color: var(--so-surface-ink, var(--so-color-brand));
	}
	.so-form__eyebrow::before { content: ''; flex: none; width: 0.6em; height: 0.6em; background: var(--so-eyebrow-mark, var(--so-color-accent)); }
	.so-form__heading {
		font-family: var(--so-text-h2-family);
		font-size: var(--so-text-h2-size);
		font-weight: var(--so-text-h2-weight);
		line-height: var(--so-text-h2-line-height);
		letter-spacing: var(--so-text-h2-tracking);
		text-transform: var(--so-text-h2-transform, none);
		font-stretch: var(--so-container-display-lettering, normal);
		text-wrap: balance;
	}
	.so-form__heading:where(h1) {
		font-family: var(--so-text-h1-family);
		font-size: var(--so-text-h1-size);
		font-weight: var(--so-text-h1-weight);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
		text-transform: var(--so-text-h1-transform, none);
	}
	.so-form__lead { max-width: 34em; font-size: var(--so-text-lead-size); line-height: var(--so-text-lead-line-height); letter-spacing: var(--so-text-lead-tracking); color: var(--so-form-muted); text-wrap: pretty; }
	.so-form__body { display: flex; flex-direction: column; min-width: 0; max-width: 40rem; }

	/* Labels above their controls, the control, then what it takes and what is wrong, each field a group of its own. */
	.so-form__form { --form-drawing-share: 60; display: grid; gap: var(--so-space-lg); }
	.so-form__field { display: grid; align-content: start; gap: var(--so-space-xs); min-width: 0; margin: 0; padding: 0; border: 0; }
	.so-form__label { font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); font-weight: var(--so-text-h3-weight); color: var(--so-form-ink); }
	.so-form__required { margin-inline-start: 0.2em; font-weight: var(--so-text-body-weight); color: var(--so-form-muted); }
	.so-form__control {
		display: block;
		width: 100%;
		min-width: 0;
		min-height: 3rem;
		margin: 0;
		padding: var(--so-space-xs) var(--so-space-sm);
		border: 1.5px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background-color: var(--so-form-field);
		color: var(--so-form-ink);
		font: inherit;
	}
	/* Sent to the first field to put right, the page stops with the field's label in view under the header. */
	.so-form__control, .so-form__toggle { scroll-margin-block-start: calc(var(--so-header-offset, 4.5rem) + 3.5rem); }
	.so-form__control::placeholder { color: var(--so-form-muted); opacity: 1; }
	/* Filled in by the browser, a field keeps its own fill and ink. */
	.so-form__control:where(:autofill) { -webkit-text-fill-color: var(--so-form-ink); caret-color: var(--so-form-ink); box-shadow: inset 0 0 0 100vmax var(--so-form-field); }
	.so-form__control:where(textarea) { min-height: calc(5lh + 2 * var(--so-space-xs) + 3px); resize: vertical; }
	/* A dropdown: the browser's own arrow is swapped for a square-cornered chevron at the end edge. */
	.so-form__control:where(select) {
		appearance: none;
		padding-inline-end: calc(var(--so-space-sm) + 1.5rem);
		background-image: linear-gradient(45deg, transparent 50%, var(--so-form-ink) 50%), linear-gradient(135deg, var(--so-form-ink) 50%, transparent 50%);
		background-position: calc(100% - 1.1rem) 50%, calc(100% - 0.8rem) 50%;
		background-size: 0.3rem 0.3rem;
		background-repeat: no-repeat;
		opacity: 1;
	}
	.so-form__control:where(select:dir(rtl)) { background-position: 0.8rem 50%, 1.1rem 50%; }
	@media (forced-colors: active) { .so-form__control:where(select) { appearance: auto; background-image: none; } }
	/* The browser draws its calendar and clock in black, which a dark field hides: the same signs in the field's own ink. */
	.so-form__control:where([type='date'], [type='time'])::-webkit-calendar-picker-indicator { background: var(--so-form-ink); mask: var(--picker-sign) center / 1.25rem no-repeat; opacity: 1; }
	.so-form__control:where([type='date']) { --picker-sign: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2'%3E%3Cpath d='M4 5h16v16H4zM4 10h16M8 2v5M16 2v5'/%3E%3C/svg%3E"); }
	.so-form__control:where([type='time']) { --picker-sign: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 24' fill='none' stroke='%23000' stroke-width='2'%3E%3Ccircle cx='12' cy='12' r='9'/%3E%3Cpath d='M12 7v5l3 2'/%3E%3C/svg%3E"); }
	@media (forced-colors: active) { .so-form__control:where([type='date'], [type='time'])::-webkit-calendar-picker-indicator { background: CanvasText; } }
	@media (hover: hover) {
		.so-form__control:where(:hover:not([readonly], :disabled, [aria-invalid='true'])) { border-color: var(--so-form-edge-hover); }
	}
	.so-form__control:where(:focus-visible) { border-color: var(--so-form-ink); outline: 2px solid var(--so-surface-ink, var(--so-color-focus)); outline-offset: 2px; }
	.so-form__control:where([readonly], :disabled) { background-color: var(--so-form-raised); opacity: 1; }
	/* Wrong: a thicker edge in the error colour and the words under it, so it never rests on colour alone. */
	.so-form__control:where([aria-invalid='true']) { border-color: var(--so-form-error); box-shadow: inset 0 0 0 1px var(--so-form-error); }
	.so-form__control:where([type='email'], [type='tel'], [type='url']) { direction: ltr; }
	/* In a right-to-left form those values keep left-to-right order but line up with the other fields' start edge: the
	   control's own direction is left-to-right, so its end edge is the form's start edge. */
	.so-form__control:where([type='email'], [type='tel'], [type='url']):where(:dir(rtl)) { text-align: end; }
	.so-form__control:where([type='file']) { padding-block: var(--so-space-xs); cursor: pointer; }
	.so-form__control:where([type='file'])::file-selector-button {
		margin-inline-end: var(--so-space-sm);
		padding: var(--so-space-2xs) var(--so-space-sm);
		border: 1px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
		font: inherit;
		cursor: inherit;
	}
	.so-form__hint { margin: 0; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); color: var(--so-form-muted); }
	/* The whole of an answer its closed dropdown cuts short, on the lines under it: the answer itself, so in the
	   field's own ink, where the hint is quiet. */
	.so-form__chosen {
		display: block;
		font-size: var(--so-text-small-size);
		line-height: var(--so-text-small-line-height);
		overflow-wrap: anywhere;
	}
	.so-form__error { margin: 0; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); font-weight: var(--so-text-h3-weight); color: var(--so-form-error); }
	:where(.so-form__form) > :global(.so-form__privacy) { margin: 0; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); color: var(--so-form-muted); }
	:where(.so-form__form) > :global(.so-form__privacy) :global(p) { margin: 0; }

	/* The spam trap is out of sight and takes no room, so nothing measures it as a control. */
	:where(.so-form__trap) input { width: 0; height: 0; margin: 0; padding: 0; border: 0; }

	/* Choices: a row at least 44px tall, the whole row the target, a squared box (a round one for a single choice). */
	.so-form__choices { min-inline-size: 0; gap: 0; }
	:where(.so-form__choices) > .so-form__label { float: inline-start; width: 100%; padding: 0; margin-block-end: var(--so-space-2xs); }
	.so-form__option { position: relative; display: flex; align-items: flex-start; gap: var(--so-space-sm); min-height: 44px; padding-block: var(--so-space-xs); cursor: pointer; }
	:where(.so-form__choices:disabled) .so-form__option { cursor: default; }
	.so-form__option-text { min-width: 0; line-height: var(--so-text-body-line-height); }
	.so-form__toggle { position: absolute; inset: 0; width: 100%; height: 100%; margin: 0; opacity: 0; cursor: inherit; }
	.so-form__box {
		position: relative;
		flex: none;
		box-sizing: border-box;
		width: 1.375rem;
		height: 1.375rem;
		margin-block-start: calc((1lh - 1.375rem) / 2);
		border: 1.5px solid var(--so-form-edge);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-field);
	}
	.so-form__box:where(.so-form__box--radio) { border-radius: var(--so-radius-pill); }
	.so-form__box:where(.so-form__box--check)::after {
		content: '';
		position: absolute;
		inset-inline-start: 0.4rem;
		inset-block-start: 0.1rem;
		width: 0.38rem;
		height: 0.7rem;
		border: solid var(--so-form-on-tick);
		border-width: 0;
		border-inline-end-width: 2.5px;
		border-block-end-width: 2.5px;
		opacity: 0;
		transform: rotate(45deg);
	}
	:where(.so-form__toggle:checked) + .so-form__box { border-color: var(--so-form-tick); background-color: var(--so-form-tick); }
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--check)::after { opacity: 1; }
	:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) { box-shadow: inset 0 0 0 0.3rem var(--so-form-field); }
	:where(.so-form__toggle:focus-visible) + .so-form__box { outline: 2px solid var(--so-surface-ink, var(--so-color-focus)); outline-offset: 2px; }
	:where(.so-form__toggle[aria-invalid='true']:not(:checked), .so-form__choices[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box { border-color: var(--so-form-error); box-shadow: inset 0 0 0 1px var(--so-form-error); }
	:where(.so-form__toggle:disabled:not(:checked)) + .so-form__box { background: var(--so-form-raised); }
	@media (hover: hover) {
		:where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled)) + .so-form__box { border-color: var(--so-form-edge-hover); }
	}
	@media (forced-colors: active) {
		.so-form__box { forced-color-adjust: none; border-color: CanvasText; background: Canvas; }
		:where(.so-form__toggle:checked) + .so-form__box { border-color: Highlight; background: Highlight; }
		.so-form__box:where(.so-form__box--check)::after { border-color: HighlightText; }
		:where(.so-form__toggle:checked) + .so-form__box:where(.so-form__box--radio) { box-shadow: inset 0 0 0 0.3rem Canvas; }
	}
	@media (prefers-reduced-motion: no-preference) {
		.so-form__control { transition: border-color 150ms ease, background-color 150ms ease; }
		.so-form__box { transition: border-color 150ms ease, background-color 150ms ease; }
	}

	/* Sending: the button sits under the last field. Not connected: it is quiet and does not answer the pointer, and the
	   words below it say why. It never pretends to have sent anything. */
	.so-form__actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--so-space-md); margin-block-start: var(--so-space-xs); }
	.so-form__send:where(:disabled) {
		--so-btn-bg: color-mix(in srgb, var(--so-form-ink) 8%, transparent);
		--so-btn-bg-hover: var(--so-btn-bg);
		--so-btn-fg: var(--so-form-muted);
		border-color: color-mix(in srgb, var(--so-form-ink) 18%, transparent);
		cursor: not-allowed;
	}
	.so-form__send:where([aria-disabled='true']) { cursor: progress; }
	@container (max-width: 37.49rem) { :where(.so-form__actions) .so-form__send { width: 100%; } }

	/* Both live regions stay in the page; only one with something to say takes room. */
	.so-form__messages { display: grid; gap: 0; }
	.so-form__messages:where(:has(.so-form__status:not(:empty))) { margin-block-start: var(--so-space-md); }
	:where(.so-form__status:not(:empty)) + .so-form__status:where(:not(:empty)) { margin-block-start: var(--so-space-sm); }
	.so-form__status { margin: 0; font-size: var(--so-text-small-size); line-height: var(--so-text-small-line-height); }
	.so-form__status:where(:not(:empty, .so-form__status--setup)) {
		padding: var(--so-space-sm) var(--so-space-md);
		border: 1px solid var(--so-form-rule);
		border-inline-start: 4px solid var(--so-form-tick);
		border-radius: var(--so-radius-sm);
		background: var(--so-form-raised);
		color: var(--so-form-ink);
	}
	/* Show the alternative before someone starts filling in a form that cannot send. */
	.so-form__messages:where(:first-child:has(.so-form__status--setup)) {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		column-gap: var(--so-space-md);
		margin-block: 0 var(--so-space-md);
		border-block-end: 1px solid var(--so-form-rule);
		padding-block-end: var(--so-space-xs);
	}
	.so-form__status:where(.so-form__status--setup) { color: var(--so-form-muted); }
	:where(.so-form__messages) :global(.so-form__fallback) {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		min-height: 44px;
		min-inline-size: 0;
		color: var(--so-form-ink);
		font-weight: var(--so-text-h3-weight);
		font-variant-numeric: tabular-nums;
		text-decoration: underline;
		text-decoration-thickness: 1px;
		text-underline-offset: 4px;
	}
	@media (hover: hover) { :where(.so-form__messages) :global(.so-form__fallback:where(:hover)) { text-decoration-thickness: 2px; } }
	.so-form__status:where(.so-form__status--sent) { font-weight: var(--so-text-h3-weight); }
	.so-form__status:where(.so-form__status--error) { border-inline-start-color: var(--so-form-error); font-weight: var(--so-text-h3-weight); }

	/* The request sheet: on a panel of its own with a brand tab along its top edge. */
	:where(.so-form--frame-sheet) {
		--so-form-panel: var(--so-color-surface);
		--so-form-panel-edge: var(--so-color-border);
	}
	:where(.so-form--frame-sheet.so-form--tone-inverse) {
		--so-form-panel: color-mix(in srgb, var(--so-color-on-inverse) 5%, var(--so-color-inverse));
		--so-form-panel-edge: color-mix(in srgb, var(--so-color-on-inverse) 24%, transparent);
	}
	:where(.so-form--frame-sheet) .so-form__inner {
		position: relative;
		gap: var(--so-space-md);
		max-width: min(46rem, 100% - 2 * var(--so-container-gutter));
		padding: clamp(var(--so-space-md), 5cqi, var(--so-space-xl));
		border: 1px solid var(--so-form-panel-edge);
		border-block-start: 3px solid var(--so-surface-ink, var(--so-color-brand));
		border-radius: var(--so-radius-lg);
		background-color: var(--so-form-panel);
		box-shadow: var(--so-shadow-sm);
	}
	:where(.so-form--frame-sheet) .so-form__intro { max-width: none; gap: var(--so-space-xs); padding-block-end: var(--so-space-md); border-block-end: 1px solid var(--so-form-rule); }
	:where(.so-form--frame-sheet) .so-form__heading:where(:not(h1)) {
		font-size: calc(var(--so-text-h3-size) * 1.2);
		line-height: var(--so-text-h3-line-height);
	}
	:where(.so-form--frame-sheet) .so-form__lead { font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
	:where(.so-form--frame-sheet) .so-form__body { max-width: none; }
	:where(.so-form--frame-sheet) .so-form__form { gap: var(--so-space-md); }
	/* Who to reach comes first, then the job: the first question after the phone and email fields (and a choice right
	   after them, such as how to reach you) starts under a hairline, while the fields stand in one column. */
	@container (max-width: 33.99rem) {
		:where(.so-form--frame-sheet) .so-form__field:where(:has(:is(input[type='tel'], input[type='email'])) + .so-form__field:not(.so-form__choices, :has(:is(input[type='tel'], input[type='email'])))),
		:where(.so-form--frame-sheet) .so-form__field:where(:has(:is(input[type='tel'], input[type='email'])) + .so-form__choices + .so-form__field) {
			margin-block-start: var(--so-space-xs);
			padding-block-start: var(--so-space-lg);
			border-block-start: 1px solid var(--so-form-rule);
		}
	}
	:where(.so-form--frame-sheet) .so-form__actions { margin-block-start: var(--so-space-sm); padding-block-start: var(--so-space-md); border-block-start: 1px solid var(--so-form-rule); }
	@media (forced-colors: active) { :where(.so-form--frame-sheet) .so-form__inner { border-block-start-color: CanvasText; } }

	@container (min-width: 34rem) {
		/* On the sheet short answers pair up two to a row; choices, long answers and the button keep the width. */
		:where(.so-form--frame-sheet) .so-form__form { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--so-space-md); }
		:where(.so-form--frame-sheet .so-form__form) > :global(*) { grid-column: 1 / -1; }
		:where(.so-form--frame-sheet .so-form__form) > .so-form__field:where(:not(fieldset):not(:has(textarea))) { grid-column: auto; }
	}
	@container (min-width: 60rem) {
		.so-form__inner {
			--form-columns: max(2, var(--so-grid-columns));
			--form-line: calc(round(max(1, min(var(--form-columns) - 1, var(--form-columns) * var(--form-split) / 12)), 1) + 1);
			grid-template-columns: repeat(var(--form-columns), minmax(0, 1fr));
			column-gap: var(--so-grid-gutter);
			align-items: start;
		}
		.so-form__intro { grid-column: 1 / var(--form-line); max-width: none; }
		.so-form__body { grid-column: var(--form-line) / -1; max-width: none; }
		.so-form__intro:where(:only-child) { grid-column: 1 / -1; }
		.so-form__body:where(:only-child) { grid-column: 1 / span round(var(--form-columns) * 2 / 3, 1); }
		/* Beside its introduction the open form pairs its short answers too. */
		:where(.so-form--frame-open) .so-form__form { grid-template-columns: repeat(2, minmax(0, 1fr)); column-gap: var(--so-space-md); }
		:where(.so-form--frame-open .so-form__form) > :global(*) { grid-column: 1 / -1; }
		:where(.so-form--frame-open .so-form__form) > .so-form__field:where(:not(fieldset):not(:has(textarea))) { grid-column: auto; }
		:where(:is(.so-form--frame-sheet, .so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs)) .so-form__inner { grid-template-columns: minmax(0, 1fr); }
		:where(:is(.so-form--frame-sheet, .so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs)) .so-form__intro, :where(:is(.so-form--frame-sheet, .so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs)) .so-form__body { grid-column: 1 / -1; max-width: none; }
	}
	@media (forced-colors: active) { .so-form__eyebrow::before { background: Highlight; } }

	/*
	 * A frame drawn as an object of the trade: a job card, a fuse board, a run of pipe. The first single choice is the
	 * object's own part (a box to tick, a switch, a valve), the job's other questions follow, and the visitor's own
	 * details stand together at the end with the button. The heading is the page's, large, with the lead beside it.
	 */
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__inner { gap: var(--so-space-lg); }
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__intro { max-width: none; }
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__heading { font-size: min(var(--so-text-display-size), 11cqi); line-height: 0.98; letter-spacing: var(--so-text-display-tracking, inherit); }
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__lead { max-width: 36em; font-size: var(--so-text-body-size); line-height: var(--so-text-body-line-height); }
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__body { max-width: none; }
	:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form { grid-template-columns: minmax(0, 1fr); gap: var(--so-space-lg) var(--so-space-md); }
	@container (min-width: 46rem) {
		:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__intro { grid-template-columns: minmax(0, 1fr) minmax(0, 24rem); column-gap: var(--so-space-xl); align-items: end; }
		:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__eyebrow { grid-column: 1 / -1; }
		:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__heading { font-size: min(calc(1.15 * var(--so-text-display-size)), 7cqi); }
		:where(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form { grid-template-columns: repeat(6, minmax(0, 1fr)); }
		:where(:is(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form) > :global(*) { grid-column: 1 / -1; }
		:where(:is(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form) > .so-form__field:where(:not(.so-form__field--main)) { grid-column: span 2; }
		:where(:is(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form) > .so-form__field--long { grid-column: span 4; grid-row: span 2; }
		/* The first of the visitor's own details starts a row, whatever came before it. */
		:where(:is(.so-form--frame-ticket, .so-form--frame-board, .so-form--frame-valves, .so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__form) > .so-form__field--own-first { grid-column: 1 / span 2; }
	}

	/*
	 * The job card: one sheet on the workshop's ground, punched at the top, with ruled lines to write on. The work is a
	 * list of boxes to tick, a field sent as "registration" is a number plate, and the visitor's details are the stub
	 * under the perforation.
	 */
	:where(.so-form--frame-ticket) {
		--so-form-panel: var(--so-color-surface);
		--so-form-punch: var(--so-color-background);
	}
	:where(.so-form--frame-ticket.so-form--tone-brand) { --so-form-punch: var(--so-color-sign, var(--so-color-brand)); }
	:where(.so-form--frame-ticket.so-form--tone-muted) { --so-form-punch: var(--so-color-surface-alt); }
	:where(.so-form--frame-ticket.so-form--tone-inverse) { --so-form-punch: var(--so-color-inverse); --so-form-panel: color-mix(in srgb, var(--so-color-on-inverse) 7%, var(--so-color-inverse)); }
	.so-form:where(.so-form--frame-ticket) { padding-block: clamp(var(--so-space-md), 4cqi, var(--so-space-2xl)); }
	:where(.so-form--frame-ticket) .so-form__inner {
		position: relative;
		max-width: min(var(--so-container-content), 100% - 2 * var(--so-space-sm));
		padding: clamp(var(--so-space-md), 4cqi, var(--so-space-2xl));
		padding-block-start: calc(clamp(var(--so-space-md), 4cqi, var(--so-space-2xl)) + 2.5rem);
		border-radius: var(--so-radius-md);
		background: var(--so-form-panel);
		box-shadow: var(--so-shadow-md);
	}
	/* The hole it hangs from. */
	:where(.so-form--frame-ticket) .so-form__inner::before { content: ''; position: absolute; inset-block-start: 1rem; inset-inline: 0; width: 1.75rem; height: 1.75rem; margin-inline: auto; border-radius: 50%; background: var(--so-form-punch); box-shadow: 0 0 0 0.375rem color-mix(in srgb, var(--so-form-ink) 10%, var(--so-form-panel)); }
	:where(.so-form--frame-ticket) .so-form__intro { padding-block-end: var(--so-space-md); border-block-end: 4px solid var(--so-form-ink); }
	:where(.so-form--frame-ticket) .so-form__control {
		border: 0;
		border-block-end: 2px solid var(--so-form-edge);
		border-radius: 0;
		background-color: transparent;
		padding-inline: 0;
		font-size: calc(1.15 * var(--so-text-body-size));
	}
	:where(.so-form--frame-ticket) .so-form__control:where([aria-invalid='true']) { border-color: var(--so-form-error); box-shadow: 0 2px 0 var(--so-form-error); }
	/* Lines to write on, one to each line of the answer. */
	:where(.so-form--frame-ticket) .so-form__control:where(textarea) {
		--so-form-line: 2.25rem;
		min-height: calc(5 * var(--so-form-line));
		padding-block: 0;
		border: 0;
		line-height: var(--so-form-line);
		background: repeating-linear-gradient(transparent 0 calc(var(--so-form-line) - 2px), var(--so-form-edge) 0 var(--so-form-line)) local;
		background-color: transparent;
	}
	/* Boxes to tick, in ruled columns. */
	:where(.so-form--frame-ticket) .so-form__field--main { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 14.5rem), 1fr)); gap: 0 var(--so-space-md); }
	:where(.so-form--frame-ticket .so-form__field--main) > .so-form__label { float: none; margin: 0; padding-block-end: var(--so-space-2xs); }
	:where(.so-form--frame-ticket .so-form__field--main) > .so-form__hint, :where(.so-form--frame-ticket .so-form__field--main) > .so-form__error { grid-column: 1 / -1; padding-block-start: var(--so-space-xs); }
	:where(.so-form--frame-ticket .so-form__field--main) > .so-form__option { align-items: center; min-height: 3.25rem; border-block-start: 1px solid var(--so-form-rule); font-size: calc(1.1 * var(--so-text-body-size)); font-weight: var(--so-text-h3-weight); }
	:where(.so-form--frame-ticket .so-form__field--main) .so-form__box { width: 1.75rem; height: 1.75rem; margin: 0; border-width: 2px; border-radius: 0; }
	:where(.so-form--frame-ticket .so-form__field--main .so-form__toggle:checked) + .so-form__box {
		background: linear-gradient(45deg, transparent 44%, var(--so-form-on-tick) 44% 56%, transparent 56%), linear-gradient(-45deg, transparent 44%, var(--so-form-on-tick) 44% 56%, transparent 56%), var(--so-form-tick);
		box-shadow: none;
	}
	/* The number plate: wide letters on the highlight, a screw at each end. */
	:where(.so-form--frame-ticket .so-form__field--plate) .so-form__control {
		--so-form-ink: var(--so-color-on-accent, var(--so-color-text));
		min-height: 5rem;
		padding-inline: 2.25rem;
		border: 3px solid var(--so-form-ink);
		border-radius: var(--so-radius-md);
		background: radial-gradient(circle, var(--so-form-ink) 0.22rem, transparent 0.26rem) 0.5rem 50% / 1rem 1rem no-repeat, radial-gradient(circle, var(--so-form-ink) 0.22rem, transparent 0.26rem) calc(100% - 0.5rem) 50% / 1rem 1rem no-repeat, var(--so-color-accent);
		color: var(--so-form-ink);
		font-family: var(--so-text-display-family);
		font-size: clamp(1.3 * var(--so-text-h3-size), 2.5cqi, 2 * var(--so-text-h3-size));
		font-weight: var(--so-text-display-weight);
		line-height: 1;
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-align: center;
		text-transform: uppercase;
	}
	/* The perforation, out to both edges of the card, and the stub under it. */
	:where(.so-form--frame-ticket) .so-form__field--own-first { position: relative; margin-block-start: var(--so-space-lg); padding-block-start: var(--so-space-xl); }
	:where(.so-form--frame-ticket) .so-form__field--own-first::before {
		content: '';
		position: absolute;
		inset-block-start: 0;
		inset-inline-start: calc(-1 * clamp(var(--so-space-md), 4cqi, var(--so-space-2xl)));
		width: min(var(--so-container-content), 100cqi - 2 * var(--so-space-sm));
		height: 0.75rem;
		background: radial-gradient(circle, var(--so-form-punch) 0.25rem, transparent 0.29rem) 0 50% / 1.125rem 0.75rem repeat-x;
		pointer-events: none;
	}
	@container (min-width: 46rem) {
		:where(.so-form--frame-ticket) .so-form__field--own:where(:not(.so-form__field--own-first)) { margin-block-start: var(--so-space-lg); padding-block-start: var(--so-space-xl); }
	}

	:where(.so-form--frame-ticket .so-form__form) > .so-form__field--long { grid-column: 1 / -1; grid-row: auto; }
	@container (min-width: 46rem) {
		/* When a short question follows the row of services, the notes can share its line. */
		:where(.so-form--frame-ticket .so-form__field--main + .so-form__field:not(.so-form__field--long, .so-form__field--own)) + .so-form__field--long { grid-column: span 4; }
	}

	/*
	 * The switches (frame board): a wall switch to each kind of job, its name printed on the plate. They are all off until
	 * one is pressed, and that plate lights up. Any other single choice is a smaller pair of the same.
	 */
	:where(.so-form--frame-board, .so-form--frame-valves) { --so-form-ground: var(--so-color-sign, var(--so-color-brand)); --so-form-lit: var(--so-color-sign-action, var(--so-color-accent)); }
	:where(:is(.so-form--frame-board, .so-form--frame-valves).so-form--tone-default) { --so-form-ground: var(--so-color-background); --so-form-lit: var(--so-color-brand); }
	:where(:is(.so-form--frame-board, .so-form--frame-valves).so-form--tone-muted) { --so-form-ground: var(--so-color-surface-alt); --so-form-lit: var(--so-color-brand); }
	:where(:is(.so-form--frame-board, .so-form--frame-valves).so-form--tone-inverse) { --so-form-ground: var(--so-color-inverse); --so-form-lit: var(--so-color-accent); }
	.so-form:where(.so-form--frame-board, .so-form--frame-valves) { overflow-x: clip; padding-block: clamp(var(--so-space-lg), 4cqi, var(--so-space-2xl)); }
	.so-form__choices:where(.so-form--frame-board *) { display: grid; }
	.so-form__choices:where(.so-form--frame-board [role='radiogroup']) {
		/* Always pale plates, whatever the ground: the dark sections' two colours, and the accent for the one that is on. */
		--breaker-ink: var(--so-color-inverse);
		--breaker-plate: color-mix(in srgb, var(--so-color-on-inverse) 60%, white);
		--breaker-edge: color-mix(in srgb, var(--breaker-ink) 26%, var(--breaker-plate));
		--breaker-low: color-mix(in srgb, var(--breaker-ink) 12%, var(--breaker-plate));
		--breaker-high: var(--breaker-plate);
		--breaker-height: calc(4rem * var(--form-object-scale) / 100);
		grid-template-columns: repeat(2, minmax(0, 1fr));
		align-self: start;
		gap: var(--so-space-sm);
	}
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__label { margin: 0; font-size: var(--so-text-h3-size); }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) > :is(.so-form__hint, .so-form__error, .so-form__label) { grid-column: 1 / -1; }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option { flex-direction: column; align-items: center; justify-content: center; gap: var(--so-space-sm); padding: var(--so-space-md) var(--so-space-xs) var(--so-space-sm); border-radius: 0.5rem; background: var(--breaker-plate); box-shadow: inset 0 -0.25rem 0 var(--breaker-edge), 0 0 0 1px var(--breaker-edge); color: var(--breaker-ink); line-height: 1.2; text-align: center; transition: background-color var(--so-motion-fast, 150ms); }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option:where(:has(:checked)) { --breaker-plate: var(--so-color-accent); --breaker-high: white; }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) .so-form__option-text { display: grid; place-items: center; min-height: 2.4em; color: inherit; font-family: var(--so-text-h3-family); font-size: clamp(0.9 * var(--so-text-body-size), 4.4cqi, 1.1 * var(--so-text-body-size)); font-weight: var(--so-text-h3-weight); line-height: 1.2; text-wrap: balance; }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) .so-form__box { display: none; }
	.so-form__breaker { order: -1; flex: none; height: var(--breaker-height); width: auto; }
	.so-form__lever { transform-origin: 50% 50%; }
	:where(.so-form__toggle:checked ~ .so-form__breaker) .so-form__lever { transform: scaleY(-1); }
	:where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option:where(:has(:focus-visible)) { outline: 3px solid var(--so-form-lit); outline-offset: 3px; }
	.so-form__choices:where(.so-form--frame-board [role='radiogroup'][aria-invalid='true']) { outline: 3px solid var(--so-form-error); outline-offset: 6px; }
	@media (hover: hover) { :where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option:where(:hover:not(:has(:checked))) { --breaker-plate: color-mix(in srgb, var(--so-color-accent) 22%, white); } }
	@container (min-width: 46rem) {
		.so-form__field--main:where(.so-form--frame-board [role='radiogroup']) { --breaker-height: calc(6rem * var(--form-object-scale) / 100); grid-template-columns: repeat(4, minmax(0, 1fr)); }
		:where(.so-form--frame-board .so-form__field--main) .so-form__option-text { font-size: clamp(1.1 * var(--so-text-body-size), 1.9cqi, 1.1 * var(--so-text-h3-size)); }
	}
	@media (forced-colors: active) { .so-form__breaker { forced-color-adjust: none; } :where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option { border: 1px solid CanvasText; } :where(.so-form--frame-board .so-form__choices[role='radiogroup']) > .so-form__option:where(:has(:checked)) { border: 4px solid Highlight; } }

	/*
	 * A run of pipe with a valve to each kind of job. The pipe is full up to the valves; opening one turns its handle in
	 * line with the branch and lets the colour through to the name under it.
	 */
	:where(.so-form--frame-valves) .so-form__field--main { --so-form-pipe: 1.25rem; --so-form-dry-ink: color-mix(in srgb, var(--so-form-ink) 34%, var(--so-form-ground)); position: relative; display: grid; }
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__label { float: none; margin: 0; padding-block-end: var(--so-space-sm); font-size: var(--so-text-h3-size); }
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__option { align-items: center; gap: var(--so-space-sm); min-height: 4rem; padding-block: 0; font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); }
	:where(.so-form--frame-valves .so-form__field--main) .so-form__option-text { line-height: 1.2; text-wrap: balance; }
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__error { padding-block-start: var(--so-space-xs); }
	/* The pipe itself runs behind every branch. */
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__option::before { content: ''; position: absolute; inset-inline-start: 0; inset-block: 0; width: var(--so-form-pipe); background: var(--so-form-lit); pointer-events: none; }
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__option:where(:nth-last-child(1 of .so-form__option))::before { inset-block-end: calc(50% - var(--so-form-pipe) / 2); border-end-start-radius: calc(var(--so-form-pipe) / 2); }
	/* The branch, then the valve's body on it and its handle across. */
	:where(.so-form--frame-valves .so-form__field--main) .so-form__box { width: 6.5rem; height: var(--so-form-pipe); margin: 0; border: 0; border-radius: 0; background: linear-gradient(to right, var(--so-form-lit) 50%, var(--so-form-flow, var(--so-form-dry-ink)) 0); box-shadow: none; }
	:where(.so-form--frame-valves .so-form__field--main) .so-form__box:where(:dir(rtl)) { background: linear-gradient(to left, var(--so-form-lit) 50%, var(--so-form-flow, var(--so-form-dry-ink)) 0); }
	:where(.so-form--frame-valves .so-form__field--main) .so-form__box::before { content: ''; position: absolute; inset-block: -0.35rem; inset-inline: calc(50% - 0.9rem); border-radius: 0.25rem; background: var(--so-form-ink); }
	:where(.so-form--frame-valves .so-form__field--main) .so-form__box::after { content: ''; position: absolute; inset-block: calc(50% - 1.5rem); inset-inline: calc(50% - 0.3rem); border: 2px solid var(--so-form-ground); border-radius: 0.4rem; background: var(--so-form-ink); }
	:where(.so-form--frame-valves .so-form__field--main .so-form__toggle:checked) + .so-form__box { --so-form-flow: var(--so-form-lit); box-shadow: none; }
	:where(.so-form--frame-valves .so-form__field--main .so-form__toggle:checked) + .so-form__box::after { rotate: 90deg; background: var(--so-form-lit); }
	:where(.so-form--frame-valves .so-form__field--main .so-form__toggle:checked) ~ .so-form__option-text { text-decoration: underline; text-decoration-color: var(--so-form-lit); text-decoration-thickness: 0.2em; text-underline-offset: 0.25em; }
	:where(.so-form--frame-valves .so-form__field--main) > .so-form__option:where(:has(:focus-visible)) { outline: 3px solid var(--so-form-ink); outline-offset: 2px; }
	:where(.so-form--frame-valves .so-form__field--main .so-form__toggle:focus-visible) + .so-form__box { outline: 0; }
	:where(.so-form--frame-valves .so-form__field--main[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box { border: 0; box-shadow: none; }
	@media (hover: hover) {
		:where(.so-form--frame-valves .so-form__field--main > .so-form__option:hover) .so-form__box::after { background: var(--so-form-lit); }
	}
	@container (min-width: 64rem) {
		:where(.so-form--frame-valves) .so-form__heading { font-size: min(var(--so-text-display-size), 5.6cqi); }
		:where(.so-form--frame-valves) .so-form__field--main { grid-template-columns: repeat(min(var(--so-form-count), 8), minmax(0, 1fr)); column-gap: var(--so-space-sm); }
		:where(.so-form--frame-valves .so-form__field--main) > :is(.so-form__label, .so-form__hint, .so-form__error) { grid-column: 1 / -1; }
		:where(.so-form--frame-valves .so-form__field--main) > .so-form__option { flex-direction: column; align-items: flex-start; padding-block: var(--so-form-pipe) var(--so-space-xs); gap: var(--so-space-xs); font-size: clamp(0.9 * var(--so-text-body-size), 1.4cqi, var(--so-text-h3-size)); }
		/* Level along the top, from the edge of the screen to the last branch, where it turns down. */
		:where(.so-form--frame-valves .so-form__field--main) > .so-form__option::before { inset-block: 0 auto; inset-inline: 0 calc(-1 * var(--so-space-sm)); width: auto; height: var(--so-form-pipe); }
		:where(.so-form--frame-valves .so-form__field--main) > .so-form__option:where(:nth-child(1 of .so-form__option))::before { inset-inline-start: calc(-1 * max(var(--so-container-gutter), (100cqi - var(--so-container-content)) / 2)); }
		:where(.so-form--frame-valves .so-form__field--main) > .so-form__option:where(:nth-last-child(1 of .so-form__option))::before { inset-block-end: auto; inset-inline-end: calc(100% - var(--so-form-pipe)); border-end-start-radius: 0; border-start-end-radius: calc(var(--so-form-pipe) / 2); }
		:where(.so-form--frame-valves .so-form__field--main) .so-form__box { width: var(--so-form-pipe); height: 6.5rem; background: linear-gradient(var(--so-form-lit) 50%, var(--so-form-flow, var(--so-form-dry-ink)) 0); }
		:where(.so-form--frame-valves .so-form__field--main) .so-form__box::before { inset-block: calc(50% - 0.9rem); inset-inline: -0.35rem; }
		:where(.so-form--frame-valves .so-form__field--main) .so-form__box::after { inset-block: calc(50% - 0.3rem); inset-inline: calc(50% - 1.5rem); }
	}
	@media (prefers-reduced-motion: no-preference) {
		:where(.so-form--frame-valves .so-form__field--main) .so-form__box::after { transition: rotate 180ms cubic-bezier(0.2, 0, 0, 1); }
	}
	@media (forced-colors: active) {
		:where(.so-form--frame-valves .so-form__field--main) .so-form__box { background: CanvasText; }
		:where(.so-form--frame-valves .so-form__field--main .so-form__toggle:checked) + .so-form__box { background: Highlight; }
		:where(.so-form--frame-ticket .so-form__field--main .so-form__toggle:checked) + .so-form__box { background: Highlight; }
	}

	/* How large the knob, the planner's rows or the dogs are drawn, in percent. */
	.so-form__field { --form-object-scale: 100; --form-plan-share: 9; }

	/*
	 * The wall control: a knob at the edge of the screen with the choices fanned round it. It points straight up, at
	 * nothing, until one is chosen, and then turns to it.
	 */
	:where(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) { --so-form-ground: var(--so-color-sign, var(--so-color-brand)); --so-form-lit: var(--so-color-sign-action, var(--so-color-accent)); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs).so-form--tone-default) { --so-form-ground: var(--so-color-background); --so-form-lit: var(--so-color-brand); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs).so-form--tone-muted) { --so-form-ground: var(--so-color-surface-alt); --so-form-lit: var(--so-color-brand); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs).so-form--tone-inverse) { --so-form-ground: var(--so-color-inverse); --so-form-lit: var(--so-color-accent); }
	:where(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs, .so-form--frame-drawing) .so-form__eyebrow { color: inherit; }
	.so-form:where(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) { overflow-x: clip; padding-block: clamp(var(--so-space-lg), 4cqi, var(--so-space-2xl)); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__field--main) > .so-form__label { float: none; margin: 0; padding-block-end: var(--so-space-sm); font-size: var(--so-text-h3-size); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__field--main) > :is(.so-form__hint, .so-form__error) { grid-column: 1 / -1; padding-block-start: var(--so-space-sm); }
	:where(:is(.so-form--frame-control, .so-form--frame-rota, .so-form--frame-dogs) .so-form__field--main) > .so-form__option:where(:has(:focus-visible)) { outline: 3px solid var(--so-form-ink); outline-offset: 3px; }
	:where(:is(.so-form--frame-rota, .so-form--frame-dogs) .so-form__field--main .so-form__toggle:focus-visible) + .so-form__box { outline: 0; }

	/* Rows and the knob's reach are counted in rems, so the angle to a choice can be worked out from its place in the list. */
	:where(.so-form--frame-control) .so-form__field--main {
		--so-form-row: 4.25;
		--so-form-reach: calc(9.5 * min(1, var(--form-object-scale) / 100));
		--so-form-turn: -90deg;
		display: grid;
		grid-template-rows: repeat(var(--so-form-count), minmax(calc(var(--so-form-row) * 1rem), auto));
	}
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option { --so-form-off: calc((var(--so-form-nth) - (var(--so-form-count) - 1) / 2) * var(--so-form-row)); grid-area: calc(var(--so-form-nth) + 1) / 1; z-index: 1; align-self: center; align-items: center; gap: var(--so-space-sm); min-height: 3rem; margin-inline-start: max(0rem, calc(sqrt(max(0, var(--so-form-reach) * var(--so-form-reach) - var(--so-form-off) * var(--so-form-off))) * 1rem - var(--so-container-gutter))); padding: 0; font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); }
	:where(.so-form--frame-control .so-form__field--main) .so-form__option-text { line-height: 1.2; text-wrap: balance; }
	:where(.so-form--frame-control .so-form__field--main .so-form__toggle:checked) ~ .so-form__option-text { text-decoration: underline; text-decoration-color: var(--so-form-lit); text-decoration-thickness: 0.2em; text-underline-offset: 0.25em; }
	:where(.so-form--frame-control .so-form__field--main) .so-form__box { width: 1.5rem; height: 1.5rem; margin: 0; }
	/* Room for the whole knob between the question and what follows its settings. */
	:where(.so-form--frame-control .so-form__field--main) > .so-form__label { padding-block-end: max(var(--so-space-sm), calc((var(--so-form-reach) - var(--so-form-count) * var(--so-form-row) / 2 + 0.75) * 1rem)); }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__hint { padding-block-start: max(var(--so-space-sm), calc((var(--so-form-reach) - var(--so-form-count) * var(--so-form-row) / 2 + 0.75) * 1rem)); grid-row: calc(var(--so-form-count) + 1); }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__error { grid-row: calc(var(--so-form-count) + 2); }
	/* The marks round it, then the knob with its grip and pointer. */
	:where(.so-form--frame-control) .so-form__field--main::before, :where(.so-form--frame-control) .so-form__field--main::after {
		--so-form-round: calc((var(--so-form-reach) - 1) * 1rem);
		content: '';
		grid-area: 1 / 1 / span var(--so-form-count);
		place-self: center start;
		box-sizing: border-box;
		width: calc(2 * var(--so-form-round));
		height: calc(2 * var(--so-form-round));
		margin-block: calc(-1 * var(--so-form-round));
		margin-inline-start: calc(-1 * var(--so-form-round) - var(--so-container-gutter));
		border-radius: 50%;
		pointer-events: none;
	}
	:where(.so-form--frame-control) .so-form__field--main::before { background: var(--so-form-ink); opacity: 0.6; mask: repeating-conic-gradient(from -0.5deg, currentColor 0 1deg, transparent 0 6deg) intersect, radial-gradient(closest-side, transparent 92%, currentColor 92.3% 99.2%, transparent 99.6%); }
	:where(.so-form--frame-control) .so-form__field--main::after {
		--so-form-round: calc((var(--so-form-reach) - 2.25) * 1rem);
		rotate: var(--so-form-turn);
		background:
			linear-gradient(var(--so-form-ground), var(--so-form-ground)) 93% 50% / 24% 0.5rem no-repeat,
			linear-gradient(color-mix(in srgb, var(--so-form-ground) 12%, var(--so-form-ink)), color-mix(in srgb, var(--so-form-ground) 30%, var(--so-form-ink))) 50% 50% / 100% 27% no-repeat,
			var(--so-form-ink);
		box-shadow: var(--so-shadow-lg);
	}
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> .so-form__option :checked)) { --so-form-turn: asin(clamp(-0.99, (var(--so-form-at) - (var(--so-form-count) - 1) / 2) * var(--so-form-row) / var(--so-form-reach), 0.99)); }
	:where(.so-form--frame-control) .so-form__field--main:where(:dir(rtl))::after { rotate: calc(180deg - var(--so-form-turn)); }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(1 of .so-form__option)) { --so-form-nth: 0; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(2 of .so-form__option)) { --so-form-nth: 1; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(3 of .so-form__option)) { --so-form-nth: 2; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(4 of .so-form__option)) { --so-form-nth: 3; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(5 of .so-form__option)) { --so-form-nth: 4; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(6 of .so-form__option)) { --so-form-nth: 5; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(7 of .so-form__option)) { --so-form-nth: 6; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(8 of .so-form__option)) { --so-form-nth: 7; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(9 of .so-form__option)) { --so-form-nth: 8; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(10 of .so-form__option)) { --so-form-nth: 9; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(11 of .so-form__option)) { --so-form-nth: 10; }
	:where(.so-form--frame-control .so-form__field--main) > .so-form__option:where(:nth-child(12 of .so-form__option)) { --so-form-nth: 11; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(1 of .so-form__option) :checked)) { --so-form-at: 0; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(2 of .so-form__option) :checked)) { --so-form-at: 1; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(3 of .so-form__option) :checked)) { --so-form-at: 2; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(4 of .so-form__option) :checked)) { --so-form-at: 3; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(5 of .so-form__option) :checked)) { --so-form-at: 4; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(6 of .so-form__option) :checked)) { --so-form-at: 5; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(7 of .so-form__option) :checked)) { --so-form-at: 6; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(8 of .so-form__option) :checked)) { --so-form-at: 7; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(9 of .so-form__option) :checked)) { --so-form-at: 8; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(10 of .so-form__option) :checked)) { --so-form-at: 9; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(11 of .so-form__option) :checked)) { --so-form-at: 10; }
	:where(.so-form--frame-control) .so-form__field--main:where(:has(> :nth-child(12 of .so-form__option) :checked)) { --so-form-at: 11; }
	@container (min-width: 46rem) {
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field:where(:not(.so-form__field--main, .so-form__field--own)) { grid-column: span 3; }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field--long { grid-column: 1 / -1; grid-row: auto; }
	}
	@container (min-width: 64rem) {
		/* When there is a dial, the other fields sit beside it. Without a single-choice question use the whole sheet. */
		:where(.so-form--frame-control) .so-form__form { grid-template-columns: minmax(0, 7fr) minmax(0, 3fr) minmax(0, 3fr); grid-template-rows: auto auto auto auto auto 1fr; row-gap: var(--so-space-md); }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > :global(*) { grid-column: 2 / -1; }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field:where(:not(.so-form__field--main, .so-form__field--long)) { grid-column: auto / span 1; }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field--long { grid-column: 2 / -1; grid-row: auto; }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field--own-first { grid-column: 2 / -1; }
		:where(.so-form--frame-control .so-form__form:has(.so-form__field--main)) > .so-form__field--main { --so-form-row: calc(6 * var(--form-object-scale) / 100); --so-form-reach: calc(16 * var(--form-object-scale) / 100); grid-area: 1 / 1 / -1 / 2; align-self: start; padding-block: var(--so-space-md) var(--so-space-xl); }
		:where(.so-form--frame-control .so-form__field--main) > .so-form__option { font-size: calc(1.15 * var(--so-text-h3-size)); }
		:where(.so-form--frame-control .so-form__field--main) .so-form__box { width: 1.75rem; height: 1.75rem; }
		:where(.so-form--frame-control) .so-form__form:where(:not(:has(.so-form__field--main))) {
			grid-template-columns: minmax(0, 1fr);
			grid-template-rows: none;
			max-inline-size: 46rem;
		}
		:where(.so-form--frame-control .so-form__form:not(:has(.so-form__field--main))) > :global(*) { grid-column: 1; }
	}
	@media (prefers-reduced-motion: no-preference) {
		:where(.so-form--frame-control) .so-form__field--main::after { transition: rotate 320ms cubic-bezier(0.3, 1.3, 0.5, 1); }
	}
	@media (forced-colors: active) {
		:where(.so-form--frame-control) .so-form__field--main::after { forced-color-adjust: none; background: linear-gradient(Canvas, Canvas) 93% 50% / 24% 0.5rem no-repeat, CanvasText; }
	}

	/*
	 * The rota: eight weeks of a wall planner with a round sticker on each clean. Only choices with matching intervals get dots.
	 * A new answer is a plain row until the author deliberately opts into the illustrated order.
	 */
	:where(.so-form--frame-rota) .so-form__field--main { display: grid; }
	:where(.so-form--frame-rota .so-form__field--main) > .so-form__option { --so-form-dot: var(--so-form-ink); flex-wrap: wrap; align-items: center; gap: 0 var(--so-space-xs); min-height: 3.5rem; padding: var(--so-space-xs); border-block-start: 2px solid var(--so-form-ink); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); }
	:where(.so-form--frame-rota .so-form__field--main) > .so-form__option:where(:nth-last-child(1 of .so-form__option)) { border-block-end: 2px solid var(--so-form-ink); }
	:where(.so-form--frame-rota .so-form__field--main) .so-form__option-text { color: inherit; line-height: 1.2; }
	/* The ring to pick, drawn here because the planner takes the place of the usual one. */
	:where(.so-form--frame-rota .so-form__field--main) > .so-form__option::before { content: ''; flex: none; box-sizing: border-box; width: 1.5rem; height: 1.5rem; border: 2px solid currentColor; border-radius: 50%; }
	:where(.so-form--frame-rota .so-form__field--main) > .so-form__option:where(:has(:checked)) { --so-form-dot: var(--so-form-ground); background: var(--so-form-ink); color: var(--so-form-ground); }
	:where(.so-form--frame-rota .so-form__field--main) > .so-form__option:where(:has(:checked))::before { border-width: 0.45rem; }
	:where(.so-form--frame-rota .so-form__field--main) .so-form__box { display: none; }
	:where(.so-form--frame-rota .so-form__field--main > .so-form__option[data-illustration]) .so-form__box {
		--so-form-week: calc(100% / 8);
		display: block;
		order: 1;
		flex: 1 0 100%;
		width: auto;
		height: calc(3rem * var(--form-object-scale) / 100);
		margin: 0;
		border: 0;
		border-radius: 0;
		background: repeating-linear-gradient(to right, color-mix(in srgb, var(--so-form-dot) 35%, transparent) 0 1px, transparent 1px var(--so-form-week));
		box-shadow: none;
	}
	:where(.so-form--frame-rota .so-form__field--main) .so-form__box::after { content: ''; position: absolute; inset: 0; background: radial-gradient(circle closest-side, var(--so-form-dot) 72%, transparent 75%) 0 0 / var(--so-form-week) 100%; mask: linear-gradient(to right, currentColor var(--so-form-week), transparent 0); }
	:where(.so-form--frame-rota .so-form__field--main > [data-illustration='clean-weekly']) .so-form__box::after { mask: none; }
	:where(.so-form--frame-rota .so-form__field--main > [data-illustration='clean-fortnightly']) .so-form__box::after { mask: repeating-linear-gradient(to right, currentColor 0 var(--so-form-week), transparent 0 25%); }
	:where(.so-form--frame-rota .so-form__field--main > [data-illustration='clean-monthly']) .so-form__box::after { mask: repeating-linear-gradient(to right, currentColor 0 var(--so-form-week), transparent 0 50%); }
	:where(.so-form--frame-rota .so-form__field--main > [data-illustration='clean-other']) .so-form__box::after { content: none; }
	:where(.so-form--frame-rota .so-form__field--main[aria-invalid='true'] .so-form__toggle:not(:checked)) + .so-form__box { box-shadow: none; }
	:where(.so-form--frame-rota .so-form__field--main[aria-invalid='true']) > .so-form__option { border-color: var(--so-form-error); }
	@media (hover: hover) {
		:where(.so-form--frame-rota .so-form__field--main) > .so-form__option:where(:hover:not(:has(:checked))) { background: color-mix(in srgb, var(--so-form-ink) 12%, transparent); }
	}
	@container (min-width: 46rem) {
		:where(.so-form--frame-rota .so-form__form) > .so-form__field--long { grid-row: auto; }
		:where(.so-form--frame-rota .so-form__field--main) > .so-form__option { flex-wrap: nowrap; gap: var(--so-space-sm); padding: 0 var(--so-space-sm); min-height: calc(4.25rem * var(--form-object-scale) / 100); }
		:where(.so-form--frame-rota .so-form__field--main) .so-form__option-text { flex: 0 0 min(15rem, 30cqi); }
		:where(.so-form--frame-rota .so-form__field--main > .so-form__option[data-illustration]) .so-form__box { flex: 1; height: auto; align-self: stretch; }
	}
	@media (forced-colors: active) { :where(.so-form--frame-rota .so-form__field--main) .so-form__box::after { forced-color-adjust: none; background: radial-gradient(circle closest-side, CanvasText 72%, transparent 75%) 0 0 / var(--so-form-week) 100%; } }

	/*
	 * Dogs by size, standing on one line. On a phone each stands at the end of its own row; from a tablet's width they
	 * stand side by side with their names under the line.
	 */
	:where(.so-form--frame-dogs) .so-form__field--main { --so-form-dog-unit: calc(0.0125rem * var(--form-object-scale) / 100); display: grid; }
	:where(.so-form--frame-dogs .so-form__field--main) > .so-form__option { align-items: flex-end; gap: var(--so-space-sm); padding-block: var(--so-space-sm) 0; border-block-end: 3px solid var(--so-form-ink); font-size: var(--so-text-h3-size); font-weight: var(--so-text-h3-weight); }
	:where(.so-form--frame-dogs .so-form__field--main) .so-form__box { width: 1.5rem; height: 1.5rem; margin: 0 0 var(--so-space-sm); }
	:where(.so-form--frame-dogs .so-form__field--main) .so-form__option-text { flex: 1; padding-block-end: var(--so-space-sm); line-height: 1.2; text-wrap: balance; }
	:where(.so-form--frame-dogs .so-form__field--main .so-form__toggle:checked) ~ .so-form__option-text { text-decoration: underline; text-decoration-color: var(--so-form-lit); text-decoration-thickness: 0.2em; text-underline-offset: 0.25em; }
	.so-form__dog { flex: none; width: calc(var(--so-form-dog-width) * var(--so-form-dog-unit)); height: calc(var(--so-form-dog-height) * var(--so-form-dog-unit)); overflow: visible; }
	.so-form__dog-body { fill: currentColor; }
	.so-form__dog-scarf { fill: var(--so-form-lit); stroke: var(--so-form-ground); stroke-width: 8; stroke-linejoin: round; visibility: hidden; }
	:where(.so-form__toggle:checked ~ .so-form__dog) .so-form__dog-scarf { visibility: visible; }
	:where(.so-form__dog--unsure) .so-form__dog-body { fill: none; stroke: currentColor; stroke-width: 7; stroke-dasharray: 16 12; }
	@media (hover: hover) { :where(.so-form__option:hover .so-form__toggle:not(:checked, :disabled) ~ .so-form__dog) .so-form__dog-scarf { visibility: visible; fill: color-mix(in srgb, var(--so-form-lit) 45%, var(--so-form-ground)); } }
	@container (min-width: 46rem) {
		:where(.so-form--frame-dogs) .so-form__field--main { --so-form-dog-unit: calc(min(0.025rem, 0.037cqi) * var(--form-object-scale) / 100); grid-template-columns: repeat(clamp(1, var(--so-form-count), 4), minmax(0, 1fr)); row-gap: var(--so-space-md); }
		:where(.so-form--frame-dogs .so-form__field--main) > .so-form__label { grid-column: 1 / -1; }
		:where(.so-form--frame-dogs .so-form__field--main) > .so-form__option { display: grid; grid-row: span 2; grid-template-columns: auto minmax(0, 1fr); grid-template-rows: subgrid; align-items: start; gap: var(--so-space-sm) var(--so-space-xs); padding: 0; border: 0; font-size: clamp(0.9 * var(--so-text-body-size), 1.5cqi, var(--so-text-h3-size)); }
		:where(.so-form--frame-dogs .so-form__field--main) .so-form__dog { box-sizing: content-box; grid-area: 1 / 1 / 2 / 3; align-self: end; }
		:where(.so-form--frame-dogs .so-form__field--main) .so-form__box, :where(.so-form--frame-dogs .so-form__field--main) .so-form__option-text { grid-row: 2; margin: 0; padding: 0; }
		:where(.so-form--frame-dogs .so-form__field--main) .so-form__option-text { padding-inline-end: var(--so-space-sm); }
		/* The line they stand on runs the whole way across. */
		:where(.so-form--frame-dogs .so-form__field--main) > .so-form__option::before { content: ''; grid-area: 1 / 1 / 2 / 3; align-self: end; height: 3px; margin-block-end: -3px; background: var(--so-form-ink); }
	}
	@media (forced-colors: active) { .so-form__dog-scarf { forced-color-adjust: none; fill: Highlight; stroke: Canvas; } }

	/* House drawing. The title, section and ruled entries share one sheet. Only a full key of six has leaders. */
	.so-form:where(.so-form--frame-drawing) {
		--drawing-paper: var(--so-color-background);
		--drawing-rule: color-mix(in srgb, currentColor 42%, transparent);
		--drawing-mark: var(--so-color-accent);
		--drawing-wash: color-mix(in srgb, var(--drawing-mark) 60%, var(--drawing-paper));
		--drawing-inset: clamp(var(--so-space-sm), 2cqi, var(--so-space-lg));
		padding-block: var(--so-space-xl);
	}
	.so-form:where(.so-form--frame-drawing:is(.so-form--tone-inverse, .so-form--tone-brand)) {
		--drawing-paper: var(--so-form-field, var(--so-color-surface));
	}
	:where(.so-form--frame-drawing) .so-form__inner {
		inline-size: min(var(--so-container-content), 100% - 2 * var(--so-container-gutter));
		grid-template-columns: minmax(0, 1fr);
		gap: 0;
		padding: 0;
		border: 1px solid currentColor;
		background: var(--drawing-paper);
	}
	:where(.so-form--frame-drawing) .so-form__intro,
	:where(.so-form--frame-drawing) .so-form__body { grid-column: 1 / -1; max-inline-size: none; }
	:where(.so-form--frame-drawing) .so-form__intro { gap: var(--so-space-xs); padding: var(--drawing-inset); }
	:where(.so-form--frame-drawing) .so-form__heading {
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		letter-spacing: var(--so-text-h1-tracking);
		font-weight: var(--so-text-h1-weight);
	}
	:where(.so-form--frame-drawing) .so-form__lead {
		font-size: var(--so-text-body-size);
		line-height: var(--so-text-body-line-height);
	}
	:where(.so-form--frame-drawing) .so-form__form { grid-template-columns: minmax(0, 1fr); gap: 0; }
	:where(.so-form--frame-drawing .so-form__form) > :global(*) { grid-column: 1 / -1; }
	:where(.so-form--frame-drawing) .so-form__field,
	:where(.so-form--frame-drawing) .so-form__actions {
		margin: 0;
		padding-block: var(--so-space-md);
		padding-inline: var(--drawing-inset);
		border-block-start: 1px solid var(--drawing-rule);
	}
	:where(.so-form--frame-drawing) .so-form__field--own-first { border-block-start-color: currentColor; }
	:where(.so-form--frame-drawing) .so-form__label {
		font-family: var(--so-text-eyebrow-family);
		font-size: var(--so-text-eyebrow-size);
		font-stretch: var(--so-container-label-lettering, normal);
		letter-spacing: var(--so-text-eyebrow-tracking);
		text-transform: var(--so-text-eyebrow-transform);
	}
	:where(.so-form--frame-drawing) .so-form__control {
		border-width: 0;
		border-block-end-width: 1.5px;
		border-radius: 0;
	}
	:where(.so-form--frame-drawing .so-form__field--long) .so-form__control {
		block-size: calc(4lh + 2 * var(--so-space-xs));
		min-block-size: calc(3lh + 2 * var(--so-space-xs));
		background-image: linear-gradient(color-mix(in srgb, currentColor 14%, transparent) 1px, transparent 1px);
		background-size: 100% 1lh;
		background-position: 0 var(--so-space-xs);
		background-attachment: local;
	}
	:where(.so-form--frame-drawing) .so-form__messages:where(:has(.so-form__status:not(:empty))) {
		margin: 0;
		padding-inline: var(--drawing-inset);
		padding-block-end: var(--so-space-md);
	}
	:where(.so-form--frame-drawing) .so-form__messages:where(:first-child) { border: 0; padding-block-end: var(--so-space-xs); }
	:where(.so-form--frame-drawing .so-form__form) > :global(.so-form__privacy) { padding: var(--drawing-inset); }
	:where(.so-form--frame-drawing) .so-form__field--main {
		grid-template-columns: repeat(clamp(1, var(--so-form-count, 1), 2), minmax(0, 1fr));
		column-gap: var(--so-space-sm);
		align-items: center;
		border-block-start-color: currentColor;
		background-image: radial-gradient(color-mix(in srgb, currentColor 13%, transparent) .8px, transparent 1px);
		background-size: var(--so-space-md) var(--so-space-md);
	}
	:where(.so-form--frame-drawing .so-form__field--main) > .so-form__label,
	:where(.so-form--frame-drawing .so-form__field--main) > .so-form__hint,
	:where(.so-form--frame-drawing .so-form__field--main) > .so-form__error,
	.so-form__section { grid-column: 1 / -1; }
	.so-form__section { display: block; inline-size: 100%; max-inline-size: 44rem; justify-self: center; }
	.so-form__section:where(:dir(rtl)) { scale: -1 1; }
	/* Change washes in the same paint as the radio, even with a site-wide transition duration. */
	.so-form__section :where(path) { transition-property: none; }
	.so-form__leaders, .so-form__callouts { display: none; }
	:where(.so-form__field--main:has(.so-form__option[data-illustration='type-extension'] :checked)) .so-form__section { --drawing-extension: var(--drawing-wash); }
	:where(.so-form__field--main:has(.so-form__option[data-illustration='type-loft'] :checked)) .so-form__section { --drawing-loft: var(--drawing-wash); }
	:where(.so-form__field--main:has(.so-form__option[data-illustration='type-kitchen'] :checked)) .so-form__section { --drawing-kitchen: var(--drawing-wash); }
	:where(.so-form__field--main:has(.so-form__option[data-illustration='type-bathroom'] :checked)) .so-form__section { --drawing-bath: var(--drawing-wash); }
	:where(.so-form__field--main:has(.so-form__option[data-illustration='type-refurb'] :checked)) .so-form__section {
		--drawing-extension: var(--drawing-wash);
		--drawing-loft: var(--drawing-wash);
		--drawing-kitchen: var(--drawing-wash);
		--drawing-bath: var(--drawing-wash);
		--drawing-house: var(--drawing-wash);
	}
	:where(.so-form--frame-drawing .so-form__field--main) .so-form__option {
		align-items: center;
		gap: var(--so-space-xs);
		align-self: stretch;
		min-block-size: 48px;
		border-block-start: 1px solid var(--drawing-rule);
	}
	:where(.so-form--frame-drawing .so-form__field--main) .so-form__option-text {
		text-wrap: balance;
		font-family: var(--so-text-h3-family);
		font-weight: var(--so-text-h3-weight);
		font-size: var(--so-text-body-size);
		font-stretch: min(100%, var(--so-container-display-lettering, 100%));
		line-height: var(--so-text-h3-line-height);
		text-transform: var(--so-text-h2-transform, none);
	}
	:where(.so-form--frame-drawing .so-form__field--main) .so-form__box { margin: 0; }
	@media (forced-colors: none) {
		:where(.so-form--frame-drawing .so-form__field--main:not([aria-invalid=true])) .so-form__box { border-color: currentColor; }
		:where(.so-form--frame-drawing .so-form__field--main .so-form__toggle:checked) + .so-form__box { background: currentColor; box-shadow: inset 0 0 0 .25rem var(--drawing-mark); }
	}
	:where(.so-form--frame-drawing .so-form__field--main .so-form__toggle:focus-visible) + .so-form__box { outline: 3px solid currentColor; outline-offset: 3px; }
	@media (hover: hover) {
		:where(.so-form--frame-drawing .so-form__option:hover:has(:enabled)) .so-form__option-text { text-decoration: underline; text-underline-offset: .2em; }
	}
	@container (max-width: 44.99rem) {
		:where(.so-form__field--leaders) .so-form__callouts { display: inline; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__option:where(:nth-of-type(4)) { grid-area: 2 / 1; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__option:where(:nth-of-type(2)) { grid-area: 2 / 2; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__option:where(:nth-of-type(3)) { grid-area: 4 / 1; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__option:where(:nth-of-type(1)) { grid-area: 4 / 2; }
	}
	@container (max-width: 23.99rem) {
		:where(.so-form--frame-drawing .so-form__field--main) .so-form__option:where(:nth-of-type(n+5)) { grid-column: 1 / -1; }
		:where(.so-form--frame-drawing .so-form__field--main) .so-form__option-text { font-stretch: min(76%, var(--so-container-display-lettering, 100%)); }
	}
	@container (max-width: 27rem) {
		:where(.so-form--frame-drawing .so-form__field--main) .so-form__option-text { font-size: var(--so-text-small-size); }
	}
	@container (min-width: 45rem) {
		:where(.so-form--frame-drawing) .so-form__form { grid-template-columns: repeat(12, minmax(0, 1fr)); }
		:where(.so-form--frame-drawing) .so-form__field:where(:not(fieldset, .so-form__field--long, :has(.so-form__toggle))) {
			grid-column: span 4;
			grid-row: span 4;
			grid-template-rows: subgrid;
			row-gap: 0;
		}
		:where(.so-form--frame-drawing .so-form__field:not(.so-form__field--long)) .so-form__control,
		:where(.so-form--frame-drawing .so-form__field:not(.so-form__field--long, fieldset)) .so-form__hint,
		:where(.so-form--frame-drawing .so-form__field:not(.so-form__field--long, fieldset)) .so-form__error { margin-block-start: var(--so-space-xs); }
		:where(.so-form--frame-drawing .so-form__field:not(fieldset, .so-form__field--long)) + .so-form__field:where(:not(fieldset, .so-form__field--long, .so-form__field--own-first)) { border-inline-start: 1px solid var(--drawing-rule); }
		:where(.so-form--frame-drawing) .so-form__field--long { grid-template-columns: minmax(0, 1fr) minmax(0, 2fr); column-gap: var(--so-space-lg); }
		:where(.so-form--frame-drawing .so-form__field--long) .so-form__control { grid-row: 1 / span 3; grid-column: 2; }
		:where(.so-form--frame-drawing) .so-form__messages { display: flex; align-items: center; gap: var(--so-space-md); flex-wrap: wrap; }
		:where(.so-form--frame-drawing) .so-form__field--leaders {
			grid-template-columns: 1fr min(1% * var(--form-drawing-share), 100% - 21rem) 1fr;
			grid-template-rows: auto repeat(3, 1fr);
			column-gap: 0;
		}
		:where(.so-form__field--leaders) .so-form__section { grid-area: 2 / 2 / 5; max-inline-size: none; }
		:where(.so-form__field--leaders) .so-form__leaders { display: inline; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__label { grid-area: 1 / 1; }
		:where(.so-form--frame-drawing .so-form__field--leaders) > .so-form__hint { grid-area: 1 / 2 / 2 / -1; justify-self: end; }
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option {
			grid-column: 1;
			align-self: center;
			border: 0;
		}
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option::after {
			content: '';
			flex: 1 0 var(--so-space-xs);
			border-block-start: 1px solid currentColor;
		}
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option:where(:nth-of-type(1), :nth-of-type(n+5)) { grid-column: 3; flex-direction: row-reverse; text-align: end; }
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option:where(:nth-of-type(2), :nth-of-type(5)) { grid-row: 2; }
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option:where(:nth-of-type(1), :nth-of-type(4)) { grid-row: 3; }
		:where(.so-form--frame-drawing .so-form__field--leaders) .so-form__option:where(:nth-of-type(3), :nth-of-type(6)) { grid-row: 4; }
	}
	@container (min-width: 60rem) {
		:where(.so-form--frame-drawing) .so-form__intro:where(:has(.so-form__heading, .so-form__eyebrow):has(.so-form__lead)) { grid-template-columns: minmax(0, 2fr) minmax(0, 1fr); column-gap: var(--so-space-lg); }
		:where(.so-form--frame-drawing) .so-form__lead:where(:not(:only-child)) { grid-area: 1 / 2 / 3; align-self: end; }
		:where(.so-form--frame-drawing) .so-form__heading { font-size: min(var(--so-text-h1-size), 4.5cqi, calc(var(--so-container-content) * .05)); }
		:where(.so-form--frame-drawing .so-form__field--main) .so-form__option-text { font-size: min(var(--so-text-h3-size), 1.8cqi); }

		/* The note and action share the last ruled row when nothing needs to sit between them. */
		:where(.so-form--frame-drawing .so-form__form:has(:global(.so-form__privacy) + .so-form__actions)) > :global(.so-form__privacy) {
			grid-column: 1 / span 9;
			align-content: center;
			border-block-start: 1px solid var(--drawing-rule);
		}
		:where(.so-form--frame-drawing :global(.so-form__privacy)) + .so-form__actions {
			grid-column: span 3;
			border-inline-start: 1px solid var(--drawing-rule);
		}
		/* With three contact fields and nothing intervening, the button takes the fourth cell.
		   Share the control row so wrapping labels and validation messages cannot push it out of line. */
		:where(.so-form--frame-drawing .so-form__form:has(.so-form__field--own-first + .so-form__field--own + .so-form__field--own + .so-form__trap + .so-form__actions)) .so-form__field--own { grid-column: span 3; border-block-start-color: currentColor; }
		:where(.so-form--frame-drawing .so-form__field--own-first + .so-form__field--own + .so-form__field--own + .so-form__trap) + .so-form__actions {
			grid-column: span 3;
			grid-row: span 4;
			display: grid;
			grid-template-rows: subgrid;
			gap: 0;
			border-block-start-color: currentColor;
			border-inline-start: 1px solid var(--drawing-rule);
		}
		:where(.so-form--frame-drawing .so-form__field--own-first + .so-form__field--own + .so-form__field--own + .so-form__trap + .so-form__actions) .so-form__send {
			grid-row: 2;
			align-self: end;
			margin-block-start: var(--so-space-2xs);
		}
		:where(.so-form--frame-drawing) .so-form__send { inline-size: 100%; }
	}

	/* Garden plan. The drawing and the key share the fieldset, so checked, restored and
	   keyboard selections all use the browser's own state, even before hydration. */
	.so-form:where(.so-form--frame-plan) {
		padding-block-start: var(--so-space-xl);
		--plan-rule: color-mix(in srgb, currentColor 24%, transparent);
	}
	:where(.so-form--frame-plan) .so-form__inner {
		grid-template-columns: minmax(0, 1fr);
		gap: var(--so-space-lg);
	}
	:where(.so-form--frame-plan) .so-form__intro,
	:where(.so-form--frame-plan) .so-form__body { grid-column: 1 / -1; max-inline-size: none; }
	:where(.so-form--frame-plan) .so-form__intro { gap: var(--so-space-xs); }
	:where(.so-form--frame-plan) .so-form__heading {
		font-size: var(--so-text-h1-size);
		line-height: var(--so-text-h1-line-height);
		font-weight: var(--so-text-h1-weight);
		letter-spacing: var(--so-text-h1-tracking);
	}
	:where(.so-form--frame-plan) .so-form__lead { font-size: var(--so-text-body-size); }
	:where(.so-form--frame-plan) .so-form__form { grid-template-columns: minmax(0, 1fr); }
	:where(.so-form--frame-plan) .so-form__field--main {
		grid-template-columns: minmax(0, 1fr);
		padding-block: var(--so-space-lg);
		border-block: 1px solid var(--plan-rule);
	}
	:where(.so-form--frame-plan .so-form__field--main) .so-form__label {
		text-wrap: balance;
		font-family: var(--so-text-h3-family);
		font-size: var(--so-text-h3-size);
		line-height: var(--so-text-h3-line-height);
		letter-spacing: var(--so-text-h3-tracking);
		margin-block-end: var(--so-space-sm);
	}
	:where(.so-form--frame-plan .so-form__field--main) .so-form__option {
		padding-inline: var(--so-space-xs);
		min-block-size: max(44px, 3.1rem);
		align-items: center;
		border-block-start: 1px solid var(--plan-rule);
	}
	:where(.so-form--frame-plan .so-form__field--main) .so-form__option-text { line-height: var(--so-text-small-line-height); text-wrap: balance; }
	:where(.so-form--frame-plan .so-form__field--main) .so-form__box { margin: 0; }
	:where(.so-form--frame-plan .so-form__field--main) .so-form__option:where(:has(:checked)) {
		background: color-mix(in srgb, currentColor 9%, transparent);
	}
	:where(.so-form--frame-plan .so-form__field--main) .so-form__option:where(:has(:focus-visible)) { outline: 2px solid currentColor; outline-offset: 2px; }
	:where(.so-form--frame-plan .so-form__field--main .so-form__toggle:focus-visible) + .so-form__box { outline: none; }
	:where(.so-form--frame-plan .so-form__field--main) .so-form__hint,
	:where(.so-form--frame-plan .so-form__field--main) .so-form__error { margin-block-start: var(--so-space-xs); }
	@media (hover: hover) {
		:where(.so-form--frame-plan .so-form__option:hover:has(:enabled)) .so-form__option-text { text-decoration: underline; text-underline-offset: .2em; }
	}

	.so-form__plan {
		display: block;
		inline-size: 100%;
		align-self: center;
		--paper: var(--so-color-background);
		--green: var(--so-color-brand);
		--sun: var(--so-color-accent);
		/* The sign can be as dark as the paper. Mix in the button colour for contrast. */
		--grass: color-mix(in srgb, var(--so-color-sign, var(--so-color-brand)) 69%, var(--so-color-brand));
		--spring: color-mix(in srgb, var(--grass) 80%, var(--paper));
		background-color: var(--paper);
		color: var(--so-color-text);
		--stone: color-mix(in srgb, var(--sun) 14%, var(--paper));
		--wall: color-mix(in srgb, var(--sun) 50%, var(--paper));
		--path: color-mix(in srgb, var(--sun) 11%, var(--paper));
		--shrub: color-mix(in srgb, var(--green) 45%, var(--paper));
		--tuft: color-mix(in srgb, var(--spring) 65%, var(--paper));
		--flower: color-mix(in srgb, var(--sun) 75%, var(--paper));
		--leaf: color-mix(in srgb, var(--green) 48%, var(--spring));
		--lawn: color-mix(in srgb, var(--spring) 58%, var(--paper));
		--edge: color-mix(in srgb, var(--green) 55%, var(--paper));
		--hedge: color-mix(in srgb, var(--green) 55%, var(--spring));
		--canopy: color-mix(in srgb, var(--green) 26%, var(--spring));
		--compost: color-mix(in srgb, var(--green) 32%, var(--paper));
		--autumn: var(--sun);
	}
	.so-form__shade { filter: blur(3px); }
	@container (max-width: 36rem) {
		.so-form__scale :where(text) { transform-box: fill-box; transform-origin: center; scale: 1.6; }
	}
	:where(.so-form__field--main:has([data-illustration='garden-design'] :checked)) .so-form__plan {
		--lawn: color-mix(in srgb, var(--grass) 85%, var(--paper));
		--stone: color-mix(in srgb, var(--sun) 32%, var(--paper));
		--wall: var(--sun);
		--canopy: color-mix(in srgb, var(--green) 38%, var(--spring));
		--hedge: color-mix(in srgb, var(--green) 65%, var(--paper));
		--flower: var(--sun);
	}
	.so-form__plan :where(*) { transition-property: none; }
	:where(.so-form__field--main:has([data-illustration]:not([data-illustration='garden-design']) :checked)) .so-form__plan {
		--stripe: .025;
		--edge: transparent;
		--green: var(--paper);
		--sun: var(--paper);
		--spring: var(--paper);
	}
	:where(.so-form__field--main:has([data-illustration='garden-patio'] :checked)) .so-form__plan {
		--stone: color-mix(in srgb, var(--so-color-accent) 38%, var(--paper));
		--wall: var(--so-color-accent);
	}
	:where(.so-form__field--main:has([data-illustration='garden-lawn'] :checked)) .so-form__plan {
		--stripe: .1;
		--shrub: color-mix(in srgb, var(--so-color-brand) 55%, var(--paper));
		--tuft: var(--grass);
		--leaf: color-mix(in srgb, var(--so-color-brand) 65%, var(--paper));
		--flower: var(--so-color-accent);
		--lawn: color-mix(in srgb, var(--grass) 82%, var(--paper));
	}
	:where(.so-form__field--main:has([data-illustration='garden-maintenance'] :checked)) .so-form__plan {
		--hedge: color-mix(in srgb, var(--so-color-brand) 65%, var(--so-color-accent));
		--edge: var(--so-color-brand);
	}
	:where(.so-form__field--main:has([data-illustration='garden-seasonal'] :checked)) .so-form__plan {
		--canopy: color-mix(in srgb, var(--so-color-accent) 55%, var(--grass));
		--autumn: var(--so-color-accent);
		--compost: color-mix(in srgb, var(--so-color-accent) 60%, var(--paper));
	}

	@container (max-width: 55.99rem) {
		.so-form__plan { grid-row: 1; grid-column: 1 / -1; margin-block-end: var(--so-space-md); }
		:where(.so-form--frame-plan .so-form__field--main) > :is(.so-form__label, .so-form__hint, .so-form__error) { grid-column: 1 / -1; }
		:where(.so-form--frame-plan) .so-form__field--main:where(:has(label:nth-of-type(6):last-of-type)) {
			grid-template-columns: repeat(2, minmax(0, 1fr));
			column-gap: var(--so-space-sm);
		}
		:where(.so-form--frame-plan .so-form__field--main) .so-form__option { gap: var(--so-space-xs); padding-inline: 0; font-size: var(--so-text-small-size); }
	}
	@container (min-width: 42rem) and (max-width: 55.99rem) {
		:where(.so-form--frame-plan) .so-form__field--main:where(:has(label:nth-of-type(6):last-of-type)) {
			grid-template-columns: repeat(3, minmax(0, 1fr));
		}
	}
	@container (min-width: 56rem) {
		:where(.so-form--frame-plan) .so-form__intro {
			grid-template-columns: minmax(0, 3fr) minmax(0, 2fr);
			column-gap: var(--so-space-lg);
			align-items: end;
		}
		:where(.so-form--frame-plan) .so-form__eyebrow { grid-column: 1 / -1; }
		:where(.so-form--frame-plan) .so-form__field--main {
			grid-template-columns: minmax(0, 1fr) clamp(15rem, (100% - var(--so-space-xl)) * (12 - var(--form-plan-share)) / 12, 50%);
			column-gap: var(--so-space-xl);
		}
		.so-form__plan { grid-area: 1 / 1 / span calc(1 + var(--so-form-count, 1)) / 2; }
		:where(.so-form__field--main:has(.so-form__hint)) .so-form__plan { grid-row-end: span calc(2 + var(--so-form-count, 1)); }
		:where(.so-form--frame-plan) .so-form__field--main > :where(:not(svg)) { grid-column: 2; }
		:where(.so-form--frame-plan .so-form__field--main) .so-form__label { align-self: end; }
		:where(.so-form--frame-plan .so-form__field--main) .so-form__option { font-size: var(--so-text-lead-size); }
		:where(.so-form--frame-plan .so-form__field--main) .so-form__hint { border-block-start: 1px solid var(--plan-rule); padding-block-start: var(--so-space-sm); margin: 0; }
	}
	@container (min-width: 46rem) {
		:where(.so-form--frame-plan) .so-form__form { grid-template-columns: repeat(6, minmax(0, 1fr)); }
		:where(.so-form--frame-plan) .so-form__form > :where(:global(*)) { grid-column: 1 / -1; }
		:where(.so-form--frame-plan) .so-form__field:where(:not(fieldset, .so-form__field--long)) { grid-column: span 3; }
		/* When the job starts with the key, two short answers and notes, let
		   the notes span both answers. Hidden service inputs take no grid space. */
		:where(.so-form--frame-plan) .so-form__form:where(:has(> .so-form__field--main:nth-child(1 of .so-form__field) + div:not(.so-form__field--long) + div:not(.so-form__field--long) + .so-form__field--long)) {
			--plan-short: 1 / span 2;
			--plan-notes: 2 / 3 / span 2 / -1;
		}
		:where(.so-form--frame-plan) .so-form__field:where(div:nth-of-type(-n+2):not(.so-form__field--long)) { grid-column: var(--plan-short, span 3); }
		:where(.so-form--frame-plan) .so-form__field--long:where(:nth-of-type(3)) {
			grid-area: var(--plan-notes, auto / 1 / auto / -1);
			grid-template-rows: auto 1fr;
		}
		:where(.so-form--frame-plan .so-form__field--long) .so-form__control { block-size: 100%; }
		:where(.so-form--frame-plan) .so-form__field--own { grid-column: span 2; }
		/* Keep the inputs level when a label wraps. Leave room below for help and errors. */
		:where(.so-form--frame-plan .so-form__form:not(:has(.so-form__field--own :is(.so-form__chosen, .so-form__hint, .so-form__error)))) .so-form__field--own { align-content: end; }
		:where(.so-form--frame-plan) .so-form__field--own-first { grid-column: 1 / span 2; }
		:where(.so-form--frame-plan) .so-form__messages { display: flex; align-items: center; flex-wrap: wrap; column-gap: var(--so-space-md); }
	}
</style>
