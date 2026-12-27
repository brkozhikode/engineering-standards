// The build must stop for this reason and no other.
def log = new File(basedir, 'build.log').text
assert log.contains('ARCH-01: no class is in an api, application, domain or infrastructure package')
